from flask import Blueprint, request, g
from marshmallow import ValidationError
from sqlalchemy import or_
from app.extensions import db
from app.middleware.authentication import auth_required
from app.models import Booking
from app.services.booking_service import create_booking, transition_booking, check_product_availability
from app.services.notification_service import create_notification
from app.utils.responses import ok, created, error
from app.utils.validators import BookingCreateSchema, ExtensionRequestSchema

booking_bp = Blueprint("bookings", __name__, url_prefix="/api/bookings")


@booking_bp.post("")
@auth_required
def create_booking_route():
    try:
        payload = BookingCreateSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    try:
        booking = create_booking(g.current_user, payload)
    except LookupError as exc:
        return error(str(exc), status=404)
    except ValueError as exc:
        return error(str(exc), status=409)
    return created({"booking": booking.to_dict()}, "Booking created successfully.")


@booking_bp.get("/mine")
@auth_required
def my_rentals():
    status = (request.args.get("status") or "").strip()
    q = Booking.query.filter_by(renter_id=g.current_user.id)
    if status:
        q = q.filter_by(status=status)
    items = q.order_by(Booking.created_at.desc()).all()
    return ok({"bookings": [b.to_dict() for b in items]})


@booking_bp.get("/requests")
@auth_required
def incoming_requests():
    status = (request.args.get("status") or "").strip()
    q = Booking.query.filter_by(owner_id=g.current_user.id)
    if status:
        q = q.filter_by(status=status)
    items = q.order_by(Booking.created_at.desc()).all()
    return ok({"bookings": [b.to_dict() for b in items]})


@booking_bp.get("/<string:ref>")
@auth_required
def get_booking(ref: str):
    if ref.isdigit():
        booking = Booking.query.get(int(ref))
    else:
        booking = Booking.query.filter_by(booking_code=ref).first()
    if not booking:
        return error("Booking not found.", status=404)
    u = g.current_user
    if u.id not in {booking.renter_id, booking.owner_id} and u.role != "admin":
        return error("Not authorized to view this booking.", status=403)
    return ok({"booking": booking.to_dict()})


@booking_bp.post("/<int:booking_id>/action")
@auth_required
def booking_action(booking_id: int):
    booking = Booking.query.get(booking_id)
    if not booking:
        return error("Booking not found.", status=404)
    body = request.get_json(silent=True) or {}
    action = (body.get("action") or "").strip().lower()
    reason = body.get("reason")
    try:
        updated = transition_booking(booking, g.current_user, action, reason=reason)
    except PermissionError as exc:
        return error(str(exc), status=403)
    except ValueError as exc:
        return error(str(exc), status=400)
    return ok({"booking": updated.to_dict()}, f"Booking action '{action}' completed.")


@booking_bp.post("/<int:booking_id>/extend")
@auth_required
def request_extension(booking_id: int):
    booking = Booking.query.get(booking_id)
    if not booking:
        return error("Booking not found.", status=404)
    if booking.renter_id != g.current_user.id:
        return error("Only the renter can request a rental extension.", status=403)
    if booking.status not in {"confirmed", "active"}:
        return error("Only confirmed or active rentals can be extended.", status=400)

    try:
        payload = ExtensionRequestSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    new_end = payload["new_end_date"]
    if new_end <= booking.end_date:
        return error("New end date must be after the current end date.", status=422)

    available, err = check_product_availability(
        booking.product_id, booking.start_date, new_end, exclude_booking_id=booking.id
    )
    if not available:
        return error(err or "Requested extension dates are unavailable.", status=409)

    booking.extension_requested_end_date = new_end
    booking.extension_status = "pending"
    create_notification(
        user_id=booking.owner_id,
        title="Rental Extension Requested",
        message=f"{booking.renter_name} requested to extend {booking.booking_code} to {new_end.isoformat()}.",
        category="booking",
        link="/dashboard",
    )
    db.session.commit()
    return ok({"booking": booking.to_dict()}, "Extension request sent to owner.")
