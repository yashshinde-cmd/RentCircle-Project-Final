from flask import Blueprint, request, g, current_app
from marshmallow import ValidationError
from sqlalchemy import or_
from app.extensions import db
from app.middleware.authentication import auth_required
from app.models import User, StudentVerification, Product, Wishlist, SavedSearch, Message
from app.services.verification_service import submit_verification
from app.services.notification_service import create_notification
from app.utils.responses import ok, created, error
from app.utils.security import save_validated_upload
from app.utils.validators import UpdateProfileSchema, MessageCreateSchema

user_bp = Blueprint("users", __name__, url_prefix="/api/users")


@user_bp.get("/profile")
@auth_required
def get_profile():
    user = g.current_user
    latest_ver = (
        StudentVerification.query.filter_by(user_id=user.id)
        .order_by(StudentVerification.submitted_at.desc())
        .first()
    )
    return ok(
        {
            "user": user.to_dict(include_private=True),
            "verification": latest_ver.to_dict() if latest_ver else None,
        }
    )


@user_bp.put("/profile")
@auth_required
def update_profile():
    try:
        payload = UpdateProfileSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    user = g.current_user
    for field in ("full_name", "phone", "college_name", "campus_location", "student_id", "bio"):
        if field in payload:
            setattr(user, field, payload[field].strip() if isinstance(payload[field], str) else payload[field])
    db.session.commit()
    return ok({"user": user.to_dict(include_private=True)}, "Profile updated successfully.")


@user_bp.get("/verification")
@auth_required
def get_verification_status():
    records = (
        StudentVerification.query.filter_by(user_id=g.current_user.id)
        .order_by(StudentVerification.submitted_at.desc())
        .all()
    )
    return ok(
        {
            "verification_status": g.current_user.verification_status,
            "is_verified_student": g.current_user.is_verified_student,
            "latest": records[0].to_dict() if records else None,
            "history": [r.to_dict() for r in records],
        }
    )


@user_bp.post("/verification")
@auth_required
def post_verification():
    user = g.current_user
    full_name = (request.form.get("full_name") or user.full_name or "").strip()
    college_name = (request.form.get("college_name") or user.college_name or "").strip()
    college_email = (request.form.get("college_email") or user.email or "").strip()
    student_id = (request.form.get("student_id") or user.student_id or "").strip()
    doc_file = request.files.get("document")

    if not all([full_name, college_name, college_email, student_id]):
        return error("Full name, college name, college email, and student ID are required.", status=422)

    if doc_file:
        try:
            filename, mime = save_validated_upload(
                doc_file,
                subfolder="verifications",
                allowed_exts=current_app.config["ALLOWED_DOC_EXTENSIONS"],
            )
        except ValueError as exc:
            return error(str(exc), status=400)
    else:
        return error("Please upload your student ID document (PNG, JPG, or PDF).", status=422)

    ver = submit_verification(
        user=user,
        full_name=full_name,
        college_name=college_name,
        college_email=college_email,
        student_id=student_id,
        document_filename=filename,
        document_mime=mime,
    )
    return created({"verification": ver.to_dict()}, "Student verification submitted for admin review.")


# --- Wishlist ---
@user_bp.get("/wishlist")
@auth_required
def get_wishlist():
    items = (
        Wishlist.query.filter_by(user_id=g.current_user.id)
        .order_by(Wishlist.created_at.desc())
        .all()
    )
    products = [w.product.to_dict() for w in items if w.product]
    return ok({"items": products, "ids": [p["id"] for p in products]})


@user_bp.post("/wishlist/<int:product_id>")
@auth_required
def toggle_wishlist(product_id: int):
    product = Product.query.get(product_id)
    if not product:
        return error("Product not found.", status=404)
    existing = Wishlist.query.filter_by(user_id=g.current_user.id, product_id=product_id).first()
    if existing:
        db.session.delete(existing)
        db.session.commit()
        return ok({"wishlisted": False, "product_id": product_id}, "Removed from wishlist.")
    db.session.add(Wishlist(user_id=g.current_user.id, product_id=product_id))
    db.session.commit()
    return created({"wishlisted": True, "product_id": product_id}, "Saved to wishlist.")


@user_bp.delete("/wishlist/<int:product_id>")
@auth_required
def remove_wishlist(product_id: int):
    existing = Wishlist.query.filter_by(user_id=g.current_user.id, product_id=product_id).first()
    if existing:
        db.session.delete(existing)
        db.session.commit()
    return ok({"wishlisted": False, "product_id": product_id}, "Removed from wishlist.")


# --- Saved Searches ---
@user_bp.get("/saved-searches")
@auth_required
def get_saved_searches():
    items = (
        SavedSearch.query.filter_by(user_id=g.current_user.id)
        .order_by(SavedSearch.created_at.desc())
        .all()
    )
    return ok({"items": [s.to_dict() for s in items]})


@user_bp.post("/saved-searches")
@auth_required
def create_saved_search():
    body = request.get_json(silent=True) or {}
    label = (body.get("label") or "").strip()
    query_params = body.get("query_params") or {}
    if not label:
        return error("Label is required for a saved search.", status=422)
    s = SavedSearch(user_id=g.current_user.id, label=label[:120], query_params=query_params)
    db.session.add(s)
    db.session.commit()
    return created({"saved_search": s.to_dict()}, "Search saved.")


@user_bp.delete("/saved-searches/<int:search_id>")
@auth_required
def delete_saved_search(search_id: int):
    s = SavedSearch.query.filter_by(id=search_id, user_id=g.current_user.id).first()
    if not s:
        return error("Saved search not found.", status=404)
    db.session.delete(s)
    db.session.commit()
    return ok(None, "Saved search removed.")


# --- Messages / Chat ---
def _conv_key(uid1: int, uid2: int, product_id: int | None = None) -> str:
    low, high = sorted([uid1, uid2])
    return f"u{low}-u{high}-p{product_id or 0}"


@user_bp.get("/messages/conversations")
@auth_required
def list_conversations():
    uid = g.current_user.id
    msgs = (
        Message.query.filter(or_(Message.sender_id == uid, Message.receiver_id == uid))
        .order_by(Message.created_at.desc())
        .all()
    )
    seen = {}
    for m in msgs:
        if m.conversation_key not in seen:
            other = m.receiver if m.sender_id == uid else m.sender
            unread = Message.query.filter_by(
                conversation_key=m.conversation_key,
                receiver_id=uid,
                is_read=False,
            ).count()
            seen[m.conversation_key] = {
                "conversation_key": m.conversation_key,
                "other_user": other.to_dict() if other else None,
                "product_id": m.product_id,
                "product_title": m.product.title if m.product else None,
                "last_message": m.body,
                "last_message_at": m.created_at.isoformat() if m.created_at else None,
                "unread_count": unread,
            }
    return ok({"conversations": list(seen.values())})


@user_bp.get("/messages/<string:conversation_key>")
@auth_required
def get_conversation_messages(conversation_key: str):
    uid = g.current_user.id
    msgs = (
        Message.query.filter_by(conversation_key=conversation_key)
        .filter(or_(Message.sender_id == uid, Message.receiver_id == uid))
        .order_by(Message.created_at.asc())
        .all()
    )
    # Mark received messages as read
    changed = False
    for m in msgs:
        if m.receiver_id == uid and not m.is_read:
            m.is_read = True
            changed = True
    if changed:
        db.session.commit()
    return ok({"messages": [m.to_dict() for m in msgs]})


@user_bp.post("/messages")
@auth_required
def send_message():
    try:
        payload = MessageCreateSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    sender = g.current_user
    receiver_id = payload["receiver_id"]
    if receiver_id == sender.id:
        return error("Cannot send a message to yourself.", status=400)
    receiver = User.query.get(receiver_id)
    if not receiver:
        return error("Recipient not found.", status=404)

    product_id = payload.get("product_id")
    key = _conv_key(sender.id, receiver_id, product_id)
    msg = Message(
        conversation_key=key,
        sender_id=sender.id,
        receiver_id=receiver_id,
        product_id=product_id,
        body=payload["body"].strip(),
    )
    db.session.add(msg)
    create_notification(
        user_id=receiver_id,
        title=f"New message from {sender.full_name}",
        message=payload["body"].strip()[:120],
        category="system",
        link=f"/messages?key={key}",
    )
    db.session.commit()
    return created({"message": msg.to_dict(), "conversation_key": key}, "Message sent.")
