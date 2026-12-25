import uuid
from datetime import date
from flask import Blueprint, request, g, current_app
from marshmallow import ValidationError
from sqlalchemy import or_, desc, asc
from app.extensions import db
from app.middleware.authentication import auth_required
from app.middleware.authorization import verified_student_required
from app.models import (
    Category,
    Product,
    ProductImage,
    ProductAvailability,
    Review,
    Complaint,
    User,
    Booking,
)
from app.services.booking_service import check_product_availability, calculate_booking_quote
from app.services.notification_service import create_notification
from app.utils.responses import ok, created, error
from app.utils.security import slugify, save_validated_upload
from app.utils.validators import ProductCreateSchema, ComplaintCreateSchema

product_bp = Blueprint("products", __name__, url_prefix="/api/products")


@product_bp.get("/categories")
def list_categories():
    cats = Category.query.filter_by(is_active=True).order_by(Category.sort_order.asc(), Category.name.asc()).all()
    return ok({"categories": [c.to_dict() for c in cats]})


@product_bp.get("/autocomplete")
def autocomplete():
    q = (request.args.get("q") or "").strip()
    if len(q) < 1:
        return ok({"suggestions": []})
    like = f"%{q}%"
    products = (
        Product.query.filter(
            Product.approval_status == "approved",
            or_(
                Product.title.ilike(like),
                Product.college_name.ilike(like),
                Product.campus_location.ilike(like),
            ),
        )
        .order_by(Product.rentals_count.desc())
        .limit(6)
        .all()
    )
    cats = Category.query.filter(Category.name.ilike(like), Category.is_active.is_(True)).limit(3).all()
    suggestions = [
        {"type": "product", "id": p.id, "label": p.title, "sub": f"₹{float(p.daily_price):.0f}/day · {p.campus_location}"}
        for p in products
    ] + [
        {"type": "category", "slug": c.slug, "label": c.name, "sub": "Category"}
        for c in cats
    ]
    return ok({"suggestions": suggestions})


@product_bp.get("")
def list_products():
    query = Product.query.join(User, Product.owner_id == User.id).join(Category, Product.category_id == Category.id)
    query = query.filter(Product.approval_status == "approved")

    search = (request.args.get("q") or "").strip()
    if search:
        like = f"%{search}%"
        query = query.filter(
            or_(
                Product.title.ilike(like),
                Product.description.ilike(like),
                Product.college_name.ilike(like),
                Product.campus_location.ilike(like),
                Category.name.ilike(like),
            )
        )

    cat_slug = (request.args.get("category") or "").strip()
    if cat_slug and cat_slug != "all":
        query = query.filter(Category.slug == cat_slug)

    campus = (request.args.get("campus") or "").strip()
    if campus:
        like_c = f"%{campus}%"
        query = query.filter(or_(Product.college_name.ilike(like_c), Product.campus_location.ilike(like_c)))

    condition = (request.args.get("condition") or "").strip()
    if condition:
        conditions = [c.strip() for c in condition.split(",") if c.strip()]
        query = query.filter(Product.condition.in_(conditions))

    min_price = request.args.get("min_price", type=float)
    max_price = request.args.get("max_price", type=float)
    max_weekly = request.args.get("max_weekly", type=float)
    if min_price is not None:
        query = query.filter(Product.daily_price >= min_price)
    if max_price is not None:
        query = query.filter(Product.daily_price <= max_price)
    if max_weekly is not None:
        query = query.filter(or_(Product.weekly_price <= max_weekly, Product.daily_price * 7 <= max_weekly))

    min_rating = request.args.get("min_rating", type=float)
    if min_rating is not None:
        query = query.filter(or_(Product.rating_avg >= min_rating, User.rating_avg >= min_rating))

    if request.args.get("verified_only") in {"true", "1", "yes"}:
        query = query.filter(User.verification_status == "approved")

    if request.args.get("available_only") in {"true", "1", "yes"}:
        query = query.filter(Product.is_available.is_(True))

    if request.args.get("featured") in {"true", "1", "yes"}:
        query = query.filter(Product.is_featured.is_(True))

    sort = request.args.get("sort", "popular")
    if sort == "newest":
        query = query.order_by(desc(Product.created_at))
    elif sort == "price_asc":
        query = query.order_by(asc(Product.daily_price))
    elif sort == "price_desc":
        query = query.order_by(desc(Product.daily_price))
    elif sort == "rating":
        query = query.order_by(desc(Product.rating_avg), desc(User.rating_avg))
    else:
        query = query.order_by(desc(Product.is_featured), desc(Product.rentals_count), desc(Product.views_count))

    page = max(1, request.args.get("page", 1, type=int))
    per_page = min(50, max(1, request.args.get("per_page", 12, type=int)))
    paginated = query.paginate(page=page, per_page=per_page, error_out=False)

    return ok(
        {"products": [p.to_dict() for p in paginated.items]},
        meta={
            "page": paginated.page,
            "per_page": paginated.per_page,
            "total": paginated.total,
            "pages": paginated.pages,
        },
    )


@product_bp.get("/mine")
@auth_required
def list_my_products():
    status = (request.args.get("status") or "").strip()
    q = Product.query.filter_by(owner_id=g.current_user.id)
    if status:
        q = q.filter_by(approval_status=status)
    items = q.order_by(Product.created_at.desc()).all()
    return ok({"products": [p.to_dict(include_details=True) for p in items]})


@product_bp.get("/<int:product_id>")
def get_product(product_id: int):
    product = Product.query.get(product_id)
    if not product:
        return error("Product not found.", status=404)

    # Allow viewing unapproved product only by owner or admin
    if product.approval_status != "approved":
        from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
        try:
            verify_jwt_in_request(optional=True)
            uid = get_jwt_identity()
            viewer = User.query.get(int(uid)) if uid else None
        except Exception:
            viewer = None
        if not viewer or (viewer.id != product.owner_id and viewer.role != "admin"):
            return error("Product is not publicly available.", status=404)
    else:
        product.views_count = (product.views_count or 0) + 1
        db.session.commit()

    reviews = Review.query.filter_by(product_id=product.id).order_by(Review.created_at.desc()).all()
    blocks = ProductAvailability.query.filter_by(product_id=product.id).all()
    active_bookings = Booking.query.filter(
        Booking.product_id == product.id,
        Booking.status.in_(["confirmed", "active", "return_requested"]),
    ).all()

    booked_ranges = [
        {"start_date": b.start_date.isoformat(), "end_date": b.end_date.isoformat(), "reason": "booked"}
        for b in active_bookings
    ] + [blk.to_dict() for blk in blocks if not blk.booking_id]

    data = product.to_dict(include_details=True)
    data["reviews"] = [r.to_dict() for r in reviews]
    data["booked_ranges"] = booked_ranges
    return ok({"product": data})


@product_bp.post("/<int:product_id>/check-availability")
def check_availability_route(product_id: int):
    body = request.get_json(silent=True) or {}
    try:
        s = date.fromisoformat(body["start_date"])
        e = date.fromisoformat(body["end_date"])
    except Exception:
        return error("Valid start_date and end_date (YYYY-MM-DD) are required.", status=422)

    product = Product.query.get(product_id)
    if not product:
        return error("Product not found.", status=404)

    available, reason = check_product_availability(product_id, s, e)
    quote = None
    if e >= s:
        q = calculate_booking_quote(product, s, e)
        quote = {k: float(v) if k != "duration_days" else v for k, v in q.items()}
    return ok({"available": available, "reason": reason, "quote": quote})


@product_bp.post("/upload-image")
@auth_required
def upload_product_image():
    file = request.files.get("image")
    if not file:
        return error("No image file uploaded.", status=422)
    try:
        filename, _ = save_validated_upload(
            file,
            subfolder="products",
            allowed_exts=current_app.config["ALLOWED_IMAGE_EXTENSIONS"],
        )
    except ValueError as exc:
        return error(str(exc), status=400)
    return created({"image_url": f"/uploads/products/{filename}", "filename": filename}, "Image uploaded.")


@product_bp.post("")
@verified_student_required
def create_product():
    try:
        payload = ProductCreateSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    cat = Category.query.get(payload["category_id"])
    if not cat:
        return error("Selected category does not exist.", status=422)

    user = g.current_user
    slug = f"{slugify(payload['title'])}-{uuid.uuid4().hex[:6]}"
    approval_status = "pending" if payload.get("submit_for_approval", True) else "draft"

    product = Product(
        owner_id=user.id,
        category_id=cat.id,
        title=payload["title"].strip(),
        slug=slug,
        description=payload["description"].strip(),
        specifications=payload.get("specifications") or {},
        condition=payload["condition"],
        hourly_price=payload.get("hourly_price"),
        daily_price=payload["daily_price"],
        weekly_price=payload.get("weekly_price"),
        security_deposit=payload.get("security_deposit", 0.0),
        college_name=payload["college_name"].strip(),
        campus_location=payload["campus_location"].strip(),
        pickup_instructions=(payload.get("pickup_instructions") or "").strip() or None,
        available_from=payload.get("available_from"),
        available_to=payload.get("available_to"),
        approval_status=approval_status,
        is_available=True,
    )
    db.session.add(product)
    db.session.flush()

    image_urls = payload.get("image_urls") or ["/images/macbook-pro-14.png"]
    for idx, url in enumerate(image_urls[:8]):
        db.session.add(
            ProductImage(
                product_id=product.id,
                image_url=url.strip(),
                is_primary=(idx == 0),
                sort_order=idx,
            )
        )

    if approval_status == "pending":
        create_notification(
            user_id=user.id,
            title="Listing Submitted for Approval",
            message=f"'{product.title}' is now queued for admin review.",
            category="product",
            link="/dashboard",
        )
    db.session.commit()
    return created(
        {"product": product.to_dict(include_details=True)},
        "Product submitted for admin approval." if approval_status == "pending" else "Draft saved.",
    )


@product_bp.put("/<int:product_id>")
@auth_required
def update_product(product_id: int):
    product = Product.query.get(product_id)
    if not product:
        return error("Product not found.", status=404)
    if product.owner_id != g.current_user.id and g.current_user.role != "admin":
        return error("You do not own this listing.", status=403)

    body = request.get_json(silent=True) or {}
    editable = [
        "title", "description", "condition", "hourly_price", "daily_price",
        "weekly_price", "security_deposit", "college_name", "campus_location",
        "pickup_instructions", "is_available", "specifications", "category_id",
    ]
    for field in editable:
        if field in body:
            setattr(product, field, body[field])

    if body.get("submit_for_approval") and product.approval_status in {"draft", "changes_requested", "rejected"}:
        product.approval_status = "pending"

    if "image_urls" in body and isinstance(body["image_urls"], list) and body["image_urls"]:
        ProductImage.query.filter_by(product_id=product.id).delete()
        for idx, url in enumerate(body["image_urls"][:8]):
            db.session.add(ProductImage(product_id=product.id, image_url=url, is_primary=(idx == 0), sort_order=idx))

    db.session.commit()
    return ok({"product": product.to_dict(include_details=True)}, "Listing updated.")


@product_bp.delete("/<int:product_id>")
@auth_required
def delete_product(product_id: int):
    product = Product.query.get(product_id)
    if not product:
        return error("Product not found.", status=404)
    if product.owner_id != g.current_user.id and g.current_user.role != "admin":
        return error("You do not own this listing.", status=403)

    active_b = Booking.query.filter(
        Booking.product_id == product.id,
        Booking.status.in_(["confirmed", "active", "return_requested"]),
    ).first()
    if active_b:
        return error("Cannot delete a product with active rentals.", status=409)

    db.session.delete(product)
    db.session.commit()
    return ok(None, "Listing deleted.")


@product_bp.post("/<int:product_id>/report")
@auth_required
def report_product(product_id: int):
    product = Product.query.get(product_id)
    if not product:
        return error("Product not found.", status=404)
    body = request.get_json(silent=True) or {}
    body.setdefault("product_id", product_id)
    body.setdefault("reported_user_id", product.owner_id)
    body.setdefault("complaint_type", "listing")
    try:
        payload = ComplaintCreateSchema().load(body)
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    c = Complaint(
        reporter_id=g.current_user.id,
        product_id=product.id,
        reported_user_id=product.owner_id,
        complaint_type="listing",
        reason=payload["reason"].strip(),
        description=payload["description"].strip(),
    )
    db.session.add(c)
    db.session.commit()
    return created({"complaint": c.to_dict()}, "Listing reported. Our moderation team will review it.")
