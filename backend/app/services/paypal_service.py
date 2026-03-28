"""PayPal payment service: subscriptions + pay-per-use."""
import httpx
from app.core.config import settings

PAYPAL_BASE = (
    "https://api-m.sandbox.paypal.com"
    if settings.PAYPAL_MODE == "sandbox"
    else "https://api-m.paypal.com"
)


async def _get_access_token() -> str:
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{PAYPAL_BASE}/v1/oauth2/token",
            data={"grant_type": "client_credentials"},
            auth=(settings.PAYPAL_CLIENT_ID, settings.PAYPAL_CLIENT_SECRET),
        )
        resp.raise_for_status()
        return resp.json()["access_token"]


async def create_paypal_order(amount_usd: float, metadata: dict) -> dict:
    """Create PayPal one-time payment order."""
    token = await _get_access_token()
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{PAYPAL_BASE}/v2/checkout/orders",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            json={
                "intent": "CAPTURE",
                "purchase_units": [{
                    "amount": {"currency_code": "USD", "value": f"{amount_usd:.2f}"},
                    "custom_id": str(metadata),
                }],
            },
        )
        resp.raise_for_status()
        data = resp.json()
        approve_url = next(
            (link["href"] for link in data["links"] if link["rel"] == "approve"), None
        )
        return {"order_id": data["id"], "approve_url": approve_url}


async def capture_paypal_order(order_id: str) -> dict:
    """Capture (complete) a PayPal order after approval."""
    token = await _get_access_token()
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{PAYPAL_BASE}/v2/checkout/orders/{order_id}/capture",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        )
        resp.raise_for_status()
        return resp.json()


async def create_paypal_subscription(plan_id: str, return_url: str, cancel_url: str) -> dict:
    """Create a PayPal subscription. plan_id must be pre-created in PayPal dashboard."""
    token = await _get_access_token()
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{PAYPAL_BASE}/v1/billing/subscriptions",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            json={
                "plan_id": plan_id,
                "application_context": {
                    "return_url": return_url,
                    "cancel_url": cancel_url,
                    "user_action": "SUBSCRIBE_NOW",
                },
            },
        )
        resp.raise_for_status()
        data = resp.json()
        approve_url = next(
            (link["href"] for link in data["links"] if link["rel"] == "approve"), None
        )
        return {"subscription_id": data["id"], "approve_url": approve_url}
