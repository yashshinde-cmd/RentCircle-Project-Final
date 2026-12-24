from flask import Blueprint, request, g
from marshmallow import ValidationError
from sqlalchemy import func
from app.extensions import db
from app.middleware.authentication import auth_required
from app.models import Booking, Product, Review, User
from app.services.notification_service import create_notification
from app.utils.responses import ok, created, error
from app.utils.validators import ReviewCreateSchema

review_bp = Blueprint("reviews", __name__, url_prefix="/api/reviews")


@review_bp.get("/product/<int:product_id>")
def product_reviews(product_id: int):
    items = (
        Review.query.filter_by(product_id=product_id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return ok({"reviews": [r.to_dict() for r in items]})


@review_bp.get("/mine")
@auth_required
def my_reviews():
    items = (
        Review.query.filter_by(reviewer_id=g.current_user.id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return ok({"reviews": [r.to_dict() for r in items]})


@review_bp.post("")
@auth_required
def create_review():
    try:
        payload = ReviewCreateSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    booking = Booking.query.get(payload["booking_id"])
    if not booking:
        return error("Booking not found.", status=404)

    user = g.current_user
    if user.id not in {booking.renter_id, booking.owner_id}:
        return error("You can only review bookings you participated in.", status=403)
    if booking.status != "completed":
        return error("Reviews can only be submitted after a rental is completed.", status=400)

    duplicate = Review.query.filter_by(booking_id=booking.id, reviewer_id=user.id).first()
    if duplicate:
        return error("You have already reviewed this rental.", status=409)

    is_renter = user.id == booking.renter_id
    reviewee_id = booking.owner_id if is_renter else booking.renter_id
    review_type = payload.get("review_type", "product" if is_renter else "renter")

    review = Review(
        booking_id=booking.id,
        product_id=booking.product_id,
        reviewer_id=user.id,
        reviewee_id=reviewee_id,
        review_type=review_type,
        rating=payload["rating"],
        comment=(payload.get("comment") or "").strip() or None,
    )
    db.session.add(review)
    db.session.flush()

    # Recompute product aggregate rating (from renter reviews)
    if is_renter:
        p_avg, p_cnt = (
            db.session.query(func.avg(Review.rating), func.count(Review.id))
            .filter(Review.product_id == booking.product_id, Review.review_type.in_(["product", "owner"]))
            .one()
        )
        product = Product.query.get(booking.product_id)
        if product:
            product.rating_avg = float(p_avg or 0.0)
            product.rating_count = int(p_cnt or 0)

    # Recompute reviewee rating
    u_avg, u_cnt = (
        db.session.query(func.avg(Review.rating), func.count(Review.id))
        .filter(Review.reviewee_id == reviewee_id)
        .one()
    )
    reviewee = User.query.get(reviewee_id)
    if reviewee:
        reviewee.rating_avg = float(u_avg or 0.0)
        reviewee.rating_count = int(u_cnt or 0)
        create_notification(
            user_id=reviewee_id,
            title="New Review Received",
            message=f"{user.full_name} left you a {payload['rating']}-star review.",
            category="review",
            link=f"/products/{booking.product_id}",
        )

    db.session.commit()
    return created({"review": review.to_dict()}, "Thank you for your review!")
