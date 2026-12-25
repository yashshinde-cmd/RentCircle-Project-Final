from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class Payment(db.Model):
    __tablename__ = "payments"

    id = db.Column(db.Integer, primary_key=True)
    booking_id = db.Column(db.Integer, db.ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)

    gateway_order_id = db.Column(db.String(100), unique=True, nullable=False, index=True)
    transaction_id = db.Column(db.String(120), unique=True, nullable=True, index=True)
    provider = db.Column(db.String(40), nullable=False, default="demo_hmac")
    payment_method = db.Column(db.String(40), nullable=False, default="upi")  # upi | card | other

    rental_amount = db.Column(db.Numeric(10, 2), nullable=False)
    deposit_amount = db.Column(db.Numeric(10, 2), nullable=False, default=0.0)
    service_fee = db.Column(db.Numeric(10, 2), nullable=False, default=0.0)
    total_amount = db.Column(db.Numeric(10, 2), nullable=False)
    currency = db.Column(db.String(10), nullable=False, default="INR")

    # created | succeeded | failed | refunded
    status = db.Column(db.String(25), nullable=False, default="created", index=True)
    is_simulated = db.Column(db.Boolean, nullable=False, default=True)
    signature_verified = db.Column(db.Boolean, nullable=False, default=False)
    failure_reason = db.Column(db.String(255), nullable=True)
    paid_at = db.Column(db.DateTime, nullable=True)

    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    booking = db.relationship("Booking", back_populates="payments")
    user = db.relationship("User")
    refunds = db.relationship("Refund", back_populates="payment", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "booking_id": self.booking_id,
            "booking_code": self.booking.booking_code if self.booking else None,
            "user_id": self.user_id,
            "gateway_order_id": self.gateway_order_id,
            "transaction_id": self.transaction_id,
            "provider": self.provider,
            "payment_method": self.payment_method,
            "rental_amount": float(self.rental_amount),
            "deposit_amount": float(self.deposit_amount),
            "service_fee": float(self.service_fee),
            "total_amount": float(self.total_amount),
            "currency": self.currency,
            "status": self.status,
            "is_simulated": self.is_simulated,
            "signature_verified": self.signature_verified,
            "failure_reason": self.failure_reason,
            "paid_at": self.paid_at.isoformat() if self.paid_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Refund(db.Model):
    __tablename__ = "refunds"

    id = db.Column(db.Integer, primary_key=True)
    payment_id = db.Column(db.Integer, db.ForeignKey("payments.id", ondelete="CASCADE"), nullable=False, index=True)
    booking_id = db.Column(db.Integer, db.ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False, index=True)
    amount = db.Column(db.Numeric(10, 2), nullable=False)
    reason = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(25), nullable=False, default="processed")  # pending | processed | failed
    refund_ref = db.Column(db.String(100), unique=True, nullable=False)
    processed_by = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    payment = db.relationship("Payment", back_populates="refunds")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "payment_id": self.payment_id,
            "booking_id": self.booking_id,
            "amount": float(self.amount),
            "reason": self.reason,
            "status": self.status,
            "refund_ref": self.refund_ref,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
