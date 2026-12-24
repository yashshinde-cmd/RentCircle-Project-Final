from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class Booking(db.Model):
    __tablename__ = "bookings"

    id = db.Column(db.Integer, primary_key=True)
    booking_code = db.Column(db.String(40), unique=True, nullable=False, index=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="RESTRICT"), nullable=False, index=True)
    renter_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)

    start_date = db.Column(db.Date, nullable=False, index=True)
    end_date = db.Column(db.Date, nullable=False, index=True)
    duration_days = db.Column(db.Integer, nullable=False)

    daily_rate = db.Column(db.Numeric(10, 2), nullable=False)
    rental_subtotal = db.Column(db.Numeric(10, 2), nullable=False)
    service_fee = db.Column(db.Numeric(10, 2), nullable=False, default=0.0)
    security_deposit = db.Column(db.Numeric(10, 2), nullable=False, default=0.0)
    total_amount = db.Column(db.Numeric(10, 2), nullable=False)

    # pending | confirmed | rejected | active | return_requested | completed | cancelled
    status = db.Column(db.String(25), nullable=False, default="pending", index=True)
    # unpaid | paid | failed | refunded | partially_refunded
    payment_status = db.Column(db.String(25), nullable=False, default="unpaid", index=True)

    pickup_location = db.Column(db.String(200), nullable=True)
    renter_name = db.Column(db.String(120), nullable=False)
    renter_email = db.Column(db.String(190), nullable=False)
    renter_phone = db.Column(db.String(30), nullable=True)
    notes = db.Column(db.Text, nullable=True)

    extension_requested_end_date = db.Column(db.Date, nullable=True)
    extension_status = db.Column(db.String(20), nullable=True)  # pending | approved | rejected
    cancellation_reason = db.Column(db.String(300), nullable=True)

    created_at = db.Column(db.DateTime, nullable=False, default=utcnow, index=True)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    product = db.relationship("Product")
    renter = db.relationship("User", foreign_keys=[renter_id])
    owner = db.relationship("User", foreign_keys=[owner_id])
    payments = db.relationship("Payment", back_populates="booking", cascade="all, delete-orphan")
    reviews = db.relationship("Review", back_populates="booking", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "booking_code": self.booking_code,
            "product_id": self.product_id,
            "product_title": self.product.title if self.product else "",
            "product_image": (self.product.images[0].image_url if self.product and self.product.images else None),
            "product_condition": self.product.condition if self.product else None,
            "renter_id": self.renter_id,
            "renter_name": self.renter_name,
            "renter_email": self.renter_email,
            "renter_phone": self.renter_phone,
            "owner_id": self.owner_id,
            "owner_name": self.owner.full_name if self.owner else "",
            "owner_avatar": self.owner.avatar_url if self.owner else None,
            "owner_verified": self.owner.is_verified_student if self.owner else False,
            "start_date": self.start_date.isoformat(),
            "end_date": self.end_date.isoformat(),
            "duration_days": self.duration_days,
            "daily_rate": float(self.daily_rate),
            "rental_subtotal": float(self.rental_subtotal),
            "service_fee": float(self.service_fee),
            "security_deposit": float(self.security_deposit),
            "total_amount": float(self.total_amount),
            "status": self.status,
            "payment_status": self.payment_status,
            "pickup_location": self.pickup_location,
            "notes": self.notes,
            "extension_requested_end_date": (
                self.extension_requested_end_date.isoformat() if self.extension_requested_end_date else None
            ),
            "extension_status": self.extension_status,
            "cancellation_reason": self.cancellation_reason,
            "has_reviewed": len(self.reviews) > 0,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
