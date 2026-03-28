from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from app.models.models import SubscriptionTier


# ── Auth ─────────────────────────────────────────────
class UserRegister(BaseModel):
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: int
    email: str
    tier: SubscriptionTier
    is_premium: bool
    subscription_end_date: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


# ── Video ────────────────────────────────────────────
class ParseRequest(BaseModel):
    url: str


class DownloadRequest(BaseModel):
    url: str
    quality: int = 720       # video height in px
    format: str = "mp4"      # mp4 | audio


class DownloadResponse(BaseModel):
    task_id: str
    status: str
    message: str


# ── Payment ──────────────────────────────────────────
class CheckoutRequest(BaseModel):
    provider: str = "stripe"  # stripe | paypal


class PayPerUseRequest(BaseModel):
    url: str
    quality: int
    provider: str = "stripe"


class WebhookEvent(BaseModel):
    type: str
    data: dict
