import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class SubscriptionTier(str, enum.Enum):
    FREE = "free"
    MONTHLY = "monthly"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    tier = Column(Enum(SubscriptionTier), default=SubscriptionTier.FREE)

    # Stripe
    stripe_customer_id = Column(String(100), nullable=True)
    stripe_subscription_id = Column(String(100), nullable=True)
    subscription_end_date = Column(DateTime, nullable=True)

    # PayPal
    paypal_subscription_id = Column(String(100), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    downloads = relationship("DownloadRecord", back_populates="user")

    @property
    def is_premium(self) -> bool:
        if self.tier == SubscriptionTier.MONTHLY:
            if self.subscription_end_date and self.subscription_end_date > datetime.utcnow():
                return True
        return False


class DownloadRecord(Base):
    __tablename__ = "download_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # nullable = guest pay-per-use
    url = Column(Text, nullable=False)
    platform = Column(String(50))
    title = Column(Text)
    quality = Column(String(20))
    format = Column(String(10))
    file_size_mb = Column(Float, nullable=True)
    status = Column(String(20), default="pending")   # pending | processing | done | failed
    payment_intent_id = Column(String(100), nullable=True)  # for pay-per-use guests
    paid = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="downloads")


class PayPerUseOrder(Base):
    __tablename__ = "pay_per_use_orders"

    id = Column(Integer, primary_key=True, index=True)
    session_token = Column(String(100), unique=True, index=True)  # anonymous session
    url = Column(Text, nullable=False)
    quality = Column(String(20))
    format = Column(String(10))
    amount_usd = Column(Float)
    payment_provider = Column(String(20))   # stripe | paypal
    payment_intent_id = Column(String(100))
    status = Column(String(20), default="pending")  # pending | paid | expired
    created_at = Column(DateTime, default=datetime.utcnow)
    expires_at = Column(DateTime)
