import uuid
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings
from app.models.models import User, SubscriptionTier, PayPerUseOrder
from app.schemas.schemas import CheckoutRequest, PayPerUseRequest
from app.api.routes.auth import get_current_user
from app.services import stripe_service, paypal_service

router = APIRouter(prefix="/api/payment", tags=["payment"])

FRONTEND = settings.FRONTEND_URL


# ─── Monthly Subscription ────────────────────────────────────────────────────

@router.post("/subscribe/checkout")
async def subscribe_checkout(
    body: CheckoutRequest,
    current_user: User = Depends(get_current_user),
):
    """Create subscription checkout session (requires login)."""
    if body.provider == "stripe":
        if not current_user.stripe_customer_id:
            raise HTTPException(status_code=400, detail="No Stripe customer record")
        url = stripe_service.create_subscription_checkout(
            customer_id=current_user.stripe_customer_id,
            success_url=f"{FRONTEND}/dashboard?subscribed=1",
            cancel_url=f"{FRONTEND}/pricing",
        )
        return {"checkout_url": url}

    elif body.provider == "paypal":
        # PAYPAL_MONTHLY_PLAN_ID must be set in env after creating plan in PayPal dashboard
        plan_id = settings.__dict__.get("PAYPAL_MONTHLY_PLAN_ID", "")
        if not plan_id:
            raise HTTPException(status_code=501, detail="PayPal monthly plan not configured")
        result = await paypal_service.create_paypal_subscription(
            plan_id=plan_id,
            return_url=f"{FRONTEND}/dashboard?subscribed=1",
            cancel_url=f"{FRONTEND}/pricing",
        )
        return {"checkout_url": result["approve_url"], "subscription_id": result["subscription_id"]}

    raise HTTPException(status_code=400, detail="Unknown provider")


@router.post("/subscribe/cancel")
def cancel_subscription(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Cancel subscription at period end."""
    if current_user.stripe_subscription_id:
        stripe_service.cancel_subscription(current_user.stripe_subscription_id)
        return {"message": "Subscription will cancel at period end"}
    raise HTTPException(status_code=400, detail="No active subscription found")


@router.post("/billing-portal")
def billing_portal(current_user: User = Depends(get_current_user)):
    """Redirect to Stripe billing portal."""
    if not current_user.stripe_customer_id:
        raise HTTPException(status_code=400, detail="No Stripe customer")
    url = stripe_service.get_billing_portal_url(
        current_user.stripe_customer_id,
        return_url=f"{FRONTEND}/dashboard",
    )
    return {"url": url}


# ─── Pay Per Use ─────────────────────────────────────────────────────────────

@router.post("/pay-per-use/checkout")
async def pay_per_use_checkout(body: PayPerUseRequest):
    """Create one-time payment checkout (no login needed)."""
    session_token = str(uuid.uuid4())
    metadata = {
        "session_token": session_token,
        "url": body.url,
        "quality": str(body.quality),
    }

    if body.provider == "stripe":
        checkout_url = stripe_service.create_pay_per_use_checkout(
            success_url=f"{FRONTEND}/download?session={session_token}",
            cancel_url=f"{FRONTEND}/pricing",
            metadata=metadata,
        )
        return {"checkout_url": checkout_url, "session_token": session_token}

    elif body.provider == "paypal":
        result = await paypal_service.create_paypal_order(
            amount_usd=settings.PAID_PER_USE_PRICE_USD,
            metadata=metadata,
        )
        return {
            "checkout_url": result["approve_url"],
            "order_id": result["order_id"],
            "session_token": session_token,
        }

    raise HTTPException(status_code=400, detail="Unknown provider")


# ─── Stripe Webhook ──────────────────────────────────────────────────────────

@router.post("/webhook/stripe")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature", "")

    try:
        event = stripe_service.handle_webhook(payload, sig_header)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

    etype = event["type"]

    # Subscription activated
    if etype == "customer.subscription.created" or etype == "customer.subscription.updated":
        sub = event["data"]["object"]
        customer_id = sub["customer"]
        status = sub["status"]
        user = db.query(User).filter(User.stripe_customer_id == customer_id).first()
        if user and status == "active":
            user.tier = SubscriptionTier.MONTHLY
            user.stripe_subscription_id = sub["id"]
            period_end = datetime.utcfromtimestamp(sub["current_period_end"])
            user.subscription_end_date = period_end
            db.commit()

    # Subscription cancelled / expired
    elif etype == "customer.subscription.deleted":
        sub = event["data"]["object"]
        customer_id = sub["customer"]
        user = db.query(User).filter(User.stripe_customer_id == customer_id).first()
        if user:
            user.tier = SubscriptionTier.FREE
            user.stripe_subscription_id = None
            user.subscription_end_date = None
            db.commit()

    # Pay-per-use completed
    elif etype == "checkout.session.completed":
        session = event["data"]["object"]
        if session.get("mode") == "payment":
            meta = session.get("metadata", {})
            session_token = meta.get("session_token")
            if session_token:
                order = db.query(PayPerUseOrder).filter(
                    PayPerUseOrder.session_token == session_token
                ).first()
                if order:
                    order.status = "paid"
                    order.payment_intent_id = session.get("payment_intent")
                    db.commit()

    return {"received": True}


# ─── PayPal Webhook ──────────────────────────────────────────────────────────

@router.post("/webhook/paypal")
async def paypal_webhook(request: Request, db: Session = Depends(get_db)):
    data = await request.json()
    event_type = data.get("event_type", "")

    if event_type == "BILLING.SUBSCRIPTION.ACTIVATED":
        resource = data["resource"]
        sub_id = resource.get("id")
        # Match by PayPal subscription ID
        user = db.query(User).filter(User.paypal_subscription_id == sub_id).first()
        if user:
            user.tier = SubscriptionTier.MONTHLY
            # PayPal doesn't directly give period end; set 30 days
            user.subscription_end_date = datetime.utcnow() + timedelta(days=30)
            db.commit()

    elif event_type in ("BILLING.SUBSCRIPTION.CANCELLED", "BILLING.SUBSCRIPTION.EXPIRED"):
        resource = data["resource"]
        sub_id = resource.get("id")
        user = db.query(User).filter(User.paypal_subscription_id == sub_id).first()
        if user:
            user.tier = SubscriptionTier.FREE
            user.paypal_subscription_id = None
            db.commit()

    return {"received": True}
