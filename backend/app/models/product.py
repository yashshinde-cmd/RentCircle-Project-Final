from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class Category(db.Model):
    __tablename__ = "categories"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), unique=True, nullable=False)
    slug = db.Column(db.String(80), unique=True, nullable=False, index=True)
    icon = db.Column(db.String(50), nullable=False, default="Box")
    description = db.Column(db.String(255), nullable=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    sort_order = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    products = db.relationship("Product", back_populates="category", lazy="dynamic")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "slug": self.slug,
            "icon": self.icon,
            "description": self.description,
            "is_active": self.is_active,
            "sort_order": self.sort_order,
            "product_count": self.products.filter_by(approval_status="approved", is_available=True).count(),
        }


class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category_id = db.Column(db.Integer, db.ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False, index=True)

    title = db.Column(db.String(160), nullable=False, index=True)
    slug = db.Column(db.String(190), unique=True, nullable=False, index=True)
    description = db.Column(db.Text, nullable=False)
    specifications = db.Column(db.JSON, nullable=True)

    condition = db.Column(db.String(30), nullable=False, default="Like New", index=True)
    # New | Like New | Good | Fair

    hourly_price = db.Column(db.Numeric(10, 2), nullable=True)
    daily_price = db.Column(db.Numeric(10, 2), nullable=False, index=True)
    weekly_price = db.Column(db.Numeric(10, 2), nullable=True)
    security_deposit = db.Column(db.Numeric(10, 2), nullable=False, default=0.0)

    college_name = db.Column(db.String(150), nullable=False, index=True)
    campus_location = db.Column(db.String(150), nullable=False, index=True)
    pickup_instructions = db.Column(db.Text, nullable=True)

    available_from = db.Column(db.Date, nullable=True)
    available_to = db.Column(db.Date, nullable=True)
    is_available = db.Column(db.Boolean, nullable=False, default=True, index=True)
    is_featured = db.Column(db.Boolean, nullable=False, default=False, index=True)

    # draft | pending | approved | rejected | changes_requested | suspended
    approval_status = db.Column(db.String(25), nullable=False, default="pending", index=True)
    admin_feedback = db.Column(db.Text, nullable=True)
    approved_by = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_at = db.Column(db.DateTime, nullable=True)

    views_count = db.Column(db.Integer, nullable=False, default=0)
    rentals_count = db.Column(db.Integer, nullable=False, default=0)
    rating_avg = db.Column(db.Float, nullable=False, default=0.0)
    rating_count = db.Column(db.Integer, nullable=False, default=0)

    created_at = db.Column(db.DateTime, nullable=False, default=utcnow, index=True)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    owner = db.relationship("User", back_populates="products", foreign_keys=[owner_id])
    category = db.relationship("Category", back_populates="products")
    images = db.relationship(
        "ProductImage",
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="ProductImage.sort_order",
    )
    availability_blocks = db.relationship(
        "ProductAvailability",
        back_populates="product",
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_details: bool = False) -> dict:
        imgs = [img.to_dict() for img in self.images]
        primary_img = imgs[0]["image_url"] if imgs else None
        data = {
            "id": self.id,
            "owner_id": self.owner_id,
            "owner_name": self.owner.full_name if self.owner else "Student",
            "owner_avatar": self.owner.avatar_url if self.owner else None,
            "owner_verified": self.owner.is_verified_student if self.owner else False,
            "owner_rating": round((self.owner.rating_avg or 0.0), 2) if self.owner else 0.0,
            "owner_rating_count": self.owner.rating_count if self.owner else 0,
            "category_id": self.category_id,
            "category_name": self.category.name if self.category else "",
            "category_slug": self.category.slug if self.category else "",
            "title": self.title,
            "slug": self.slug,
            "condition": self.condition,
            "hourly_price": float(self.hourly_price) if self.hourly_price is not None else None,
            "daily_price": float(self.daily_price),
            "weekly_price": float(self.weekly_price) if self.weekly_price is not None else None,
            "security_deposit": float(self.security_deposit),
            "college_name": self.college_name,
            "campus_location": self.campus_location,
            "is_available": self.is_available,
            "is_featured": self.is_featured,
            "approval_status": self.approval_status,
            "admin_feedback": self.admin_feedback,
            "views_count": self.views_count,
            "rentals_count": self.rentals_count,
            "rating_avg": round(self.rating_avg or 0.0, 2),
            "rating_count": self.rating_count,
            "primary_image": primary_img,
            "images": imgs,
            "available_from": self.available_from.isoformat() if self.available_from else None,
            "available_to": self.available_to.isoformat() if self.available_to else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_details:
            data.update(
                {
                    "description": self.description,
                    "specifications": self.specifications or {},
                    "pickup_instructions": self.pickup_instructions,
                    "owner": self.owner.to_dict(include_private=False) if self.owner else None,
                    "approved_at": self.approved_at.isoformat() if self.approved_at else None,
                }
            )
        return data


class ProductImage(db.Model):
    __tablename__ = "product_images"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    image_url = db.Column(db.String(500), nullable=False)
    is_primary = db.Column(db.Boolean, nullable=False, default=False)
    sort_order = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    product = db.relationship("Product", back_populates="images")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "image_url": self.image_url,
            "is_primary": self.is_primary,
            "sort_order": self.sort_order,
        }


class ProductAvailability(db.Model):
    __tablename__ = "product_availability"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    start_date = db.Column(db.Date, nullable=False, index=True)
    end_date = db.Column(db.Date, nullable=False, index=True)
    reason = db.Column(db.String(120), nullable=False, default="booked")  # booked | owner_block | maintenance
    booking_id = db.Column(db.Integer, db.ForeignKey("bookings.id", ondelete="CASCADE"), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    product = db.relationship("Product", back_populates="availability_blocks")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "start_date": self.start_date.isoformat(),
            "end_date": self.end_date.isoformat(),
            "reason": self.reason,
            "booking_id": self.booking_id,
        }


class Wishlist(db.Model):
    __tablename__ = "wishlists"
    __table_args__ = (db.UniqueConstraint("user_id", "product_id", name="uq_wishlist_user_product"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    product = db.relationship("Product")


class SavedSearch(db.Model):
    __tablename__ = "saved_searches"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    label = db.Column(db.String(120), nullable=False)
    query_params = db.Column(db.JSON, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "label": self.label,
            "query_params": self.query_params,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
