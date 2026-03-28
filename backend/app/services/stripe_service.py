"""Stripe payment service: subscriptions + pay-per-use."""
import stripe
from datetime import datetime, timedelta
from app.core.config import settings

stripe.api_key = settings.STRIPE_SECRET_KEY


def create_stripe_customer(email: str) -> str:
    customer = stripe.Customer.create(email=email)
    return customer.id


def create_subscription_checkout(customer_id: str, success_url: str, cancel_url: str) -> str:
    """Create monthly subscription checkout session. Returns session URL."""
    session = stripe.checkout.Session.create(
        customer=customer_id,
        payment_method_types=["card"],
        mode="subscription",
        line_items=[{"price": settings.STRIPE_MONTHLY_PRICE_ID, "quantity": 1}],
        subscription_data={"trial_period_days": 0},
        success_url=success_url + "?session_id={CHECKOUT_SESSION_ID}",
        cancel_url=cancel_url,
        billing_portal_configuration=None,
    )
    return session.url


def create_pay_per_use_checkout(
    success_url: str,
    cancel_url: str,
    metadata: dict,
) -> str:
    """Create one-time pay-per-use checkout session. Returns session URL."""
    session = stripe.checkout.Session.create(
        payment_method_types=["card"],
        mode="payment",
        line_items=[{
            "price_data": {
                "currency": "usd",
                "product_data": {"name": "Video Download (HD)"},
                "unit_amount": int(settings.PAID_PER_USE_PRICE_USD * 100),
            },
            "quantity": 1,
        }],
        success_url=success_url + "?session_id={CHECKOUT_SESSION_ID}",
        cancel_url=cancel_url,
        metadata=metadata,
    )
    return session.url


def handle_webhook(payload: bytes, sig_header: str) -> dict:
    """Verify and parse Stripe webhook event."""
    event = stripe.Webhook.construct_event(
        payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
    )
    return event


def cancel_subscription(subscription_id: str) -> bool:
    sub = stripe.Subscription.modify(subscription_id, cancel_at_period_end=True)
    return sub.cancel_at_period_end


def get_billing_portal_url(customer_id: str, return_url: str) -> str:
    session = stripe.billing_portal.Session.create(
        customer=customer_id,
        return_url=return_url,
    )
    return session.url
