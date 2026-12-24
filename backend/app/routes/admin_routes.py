from datetime import datetime, timezone
from pathlib import Path
from flask import Blueprint, request, g, current_app, send_from_directory
from marshmallow import ValidationError
from app.extensions import db
from app.middleware.authorization import admin_required
from app.models import (
    User,
    StudentVerification,
    Product,
    Booking,
    Payment,
    Complaint,
    AdminLog,
    Category,
)
from app.services.verification_service import review_verification
from app.services.notification_service import create_notification, log_admin_action
from app.utils.responses import ok, created, error
from app.utils.security import slugify
from app.utils.validators import CategorySchema

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


# --- Student Verifications ---
@admin_bp.get("/verifications")
@admin_required
def list_verifications():
    status = (request.args.get("status") or "").strip()
    q = StudentVerification.query
    if status:
        q = q.filter_by(status=status)
    items = q.order_by(StudentVerification.submitted_at.desc()).all()
    return ok({"verifications": [v.to_dict(include_document_url=True) for v in items]})


@admin_bp.get("/verifications/<int:ver_id>/document")
@admin_required
def download_verification_doc(ver_id: int):
    ver = StudentVerification.query.get(ver_id)
    if not ver or not ver.document_filename:
        return error("Document not found.", status=404)
    ver_dir = (Path(current_app.config["UPLOAD_FOLDER"]) / "verifications").resolve()
    return send_from_directory(str(ver_dir), ver.document_filename)


@admin_bp.post("/verifications/<int:ver_id>/review")
@admin_required
def review_verification_route(ver_id: int):
    body = request.get_json(silent=True) or {}
    decision = (body.get("decision") or "").strip()
    feedback = body.get("feedback")
    try:
        ver = review_verification(ver_id, g.current_user, decision, feedback)
    except LookupError as exc:
        return error(str(exc), status=404)
    except ValueError as exc:
        return error(str(exc), status=400)
    return ok({"verification": ver.to_dict(include_document_url=True)}, f"Verification marked '{decision}'.")


# --- Product Approvals & Management ---
@admin_bp.get("/products")
@admin_required
def list_all_products():
    status = (request.args.get("status") or "").strip()
    q = Product.query
    if status:
        q = q.filter_by(approval_status=status)
    items = q.order_by(Product.created_at.desc()).all()
    return ok({"products": [p.to_dict(include_details=True) for p in items]})


@admin_bp.post("/products/<int:product_id>/review")
@admin_required
def review_product(product_id: int):
    product = Product.query.get(product_id)
    if not product:
        return error("Product not found.", status=404)
    body = request.get_json(silent=True) or {}
    decision = (body.get("decision") or "").strip()
    feedback = (body.get("feedback") or "").strip() or None

    if decision not in {"approved", "rejected", "changes_requested", "suspended"}:
        return error("Invalid product review decision.", status=400)

    product.approval_status = decision
    product.admin_feedback = feedback
    product.approved_by = g.current_user.id
    if decision == "approved":
        product.approved_at = datetime.now(timezone.utc).replace(tzinfo=None)
        if "is_featured" in body:
            product.is_featured = bool(body["is_featured"])
        notif_title = "Product Approved & Published"
        notif_msg = f"'{product.title}' is now live on the RentCircle marketplace!"
        action_label = "Published Product"
    elif decision == "rejected":
        notif_title = "Product Listing Rejected"
        notif_msg = f"'{product.title}' was rejected. {feedback or 'Please review listing guidelines.'}"
        action_label = "Rejected Product"
    elif decision == "suspended":
        notif_title = "Product Listing Suspended"
        notif_msg = f"'{product.title}' was suspended by moderation. {feedback or ''}"
        action_label = "Suspended Product"
    else:
        notif_title = "Changes Requested on Listing"
        notif_msg = f"Please update '{product.title}': {feedback or 'Add clearer details or photos.'}"
        action_label = "Requested Product Changes"

    create_notification(
        user_id=product.owner_id,
        title=notif_title,
        message=notif_msg,
        category="product",
        link="/dashboard",
    )
    log_admin_action(
        admin_id=g.current_user.id,
        action=action_label,
        target_type="product",
        target_id=product.id,
        target_label=product.title,
        details=feedback,
    )
    db.session.commit()
    return ok({"product": product.to_dict(include_details=True)}, f"Product marked '{decision}'.")


# --- Users Management ---
@admin_bp.get("/users")
@admin_required
def list_users():
    q = User.query.order_by(User.created_at.desc())
    search = (request.args.get("q") or "").strip()
    if search:
        like = f"%{search}%"
        q = q.filter(User.full_name.ilike(like) | User.email.ilike(like) | User.college_name.ilike(like))
    users = q.all()
    return ok({"users": [u.to_dict(include_private=True) for u in users]})


@admin_bp.post("/users/<int:user_id>/suspend")
@admin_required
def toggle_suspend_user(user_id: int):
    user = User.query.get(user_id)
    if not user:
        return error("User not found.", status=404)
    if user.role == "admin":
        return error("Cannot suspend an administrator account.", status=400)
    body = request.get_json(silent=True) or {}
    suspend = bool(body.get("suspend", True))
    reason = (body.get("reason") or "Policy violation").strip()

    user.is_suspended = suspend
    user.suspension_reason = reason if suspend else None
    log_admin_action(
        admin_id=g.current_user.id,
        action="Suspended User" if suspend else "Restored User",
        target_type="user",
        target_id=user.id,
        target_label=f"{user.full_name} ({user.email})",
        details=reason if suspend else "Account restored",
    )
    create_notification(
        user_id=user.id,
        title="Account Suspended" if suspend else "Account Restored",
        message=(
            f"Your account was suspended: {reason}" if suspend else "Your account access has been restored."
        ),
        category="system",
    )
    db.session.commit()
    return ok({"user": user.to_dict(include_private=True)}, "User status updated.")


# --- Bookings & Payments ---
@admin_bp.get("/bookings")
@admin_required
def list_all_bookings():
    status = (request.args.get("status") or "").strip()
    q = Booking.query
    if status:
        q = q.filter_by(status=status)
    items = q.order_by(Booking.created_at.desc()).all()
    return ok({"bookings": [b.to_dict() for b in items]})


@admin_bp.get("/payments")
@admin_required
def list_all_payments():
    items = Payment.query.order_by(Payment.created_at.desc()).all()
    return ok({"payments": [p.to_dict() for p in items]})


# --- Complaints & Disputes ---
@admin_bp.get("/complaints")
@admin_required
def list_complaints():
    status = (request.args.get("status") or "").strip()
    q = Complaint.query
    if status:
        q = q.filter_by(status=status)
    items = q.order_by(Complaint.created_at.desc()).all()
    return ok({"complaints": [c.to_dict() for c in items]})


@admin_bp.post("/complaints/<int:complaint_id>/resolve")
@admin_required
def resolve_complaint(complaint_id: int):
    c = Complaint.query.get(complaint_id)
    if not c:
        return error("Complaint not found.", status=404)
    body = request.get_json(silent=True) or {}
    new_status = (body.get("status") or "resolved").strip()
    if new_status not in {"open", "investigating", "resolved", "dismissed"}:
        return error("Invalid complaint status.", status=400)
    c.status = new_status
    c.admin_notes = (body.get("admin_notes") or "").strip() or c.admin_notes
    if new_status in {"resolved", "dismissed"}:
        c.resolved_by = g.current_user.id
        c.resolved_at = datetime.now(timezone.utc).replace(tzinfo=None)
    log_admin_action(
        admin_id=g.current_user.id,
        action=f"Complaint {new_status.title()}",
        target_type="complaint",
        target_id=c.id,
        target_label=c.reason,
        details=c.admin_notes,
    )
    create_notification(
        user_id=c.reporter_id,
        title=f"Report Update: {c.reason}",
        message=f"Status updated to {new_status}. {c.admin_notes or ''}",
        category="dispute",
    )
    db.session.commit()
    return ok({"complaint": c.to_dict()}, "Complaint updated.")


# --- Categories CRUD ---
@admin_bp.post("/categories")
@admin_required
def create_category():
    try:
        payload = CategorySchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    slug = slugify(payload.get("slug") or payload["name"])
    if Category.query.filter_by(slug=slug).first():
        return error("A category with this slug already exists.", status=409)
    c = Category(
        name=payload["name"].strip(),
        slug=slug,
        icon=payload.get("icon", "Box"),
        description=payload.get("description"),
        is_active=payload.get("is_active", True),
        sort_order=payload.get("sort_order", 0),
    )
    db.session.add(c)
    log_admin_action(g.current_user.id, "Created Category", "category", None, c.name)
    db.session.commit()
    return created({"category": c.to_dict()}, "Category created.")


@admin_bp.put("/categories/<int:cat_id>")
@admin_required
def update_category(cat_id: int):
    c = Category.query.get(cat_id)
    if not c:
        return error("Category not found.", status=404)
    body = request.get_json(silent=True) or {}
    for field in ("name", "icon", "description", "is_active", "sort_order"):
        if field in body:
            setattr(c, field, body[field])
    db.session.commit()
    return ok({"category": c.to_dict()}, "Category updated.")


@admin_bp.delete("/categories/<int:cat_id>")
@admin_required
def delete_category(cat_id: int):
    c = Category.query.get(cat_id)
    if not c:
        return error("Category not found.", status=404)
    if c.products.count() > 0:
        return error("Cannot delete a category that still has products.", status=409)
    db.session.delete(c)
    db.session.commit()
    return ok(None, "Category deleted.")


# --- Logs ---
@admin_bp.get("/logs")
@admin_required
def list_logs():
    logs = AdminLog.query.order_by(AdminLog.created_at.desc()).limit(100).all()
    return ok({"logs": [l.to_dict() for l in logs]})
