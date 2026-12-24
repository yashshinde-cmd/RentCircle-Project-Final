from flask import Blueprint, request, g
from marshmallow import ValidationError
from app.middleware.authentication import auth_required
from app.middleware.authorization import admin_required
from app.models import Booking, Payment
from app.services.payment_service import create_payment_order, verify_and_capture_payment, process_refund
from app.utils.responses import ok, created, error
from app.utils.validators import PaymentCreateOrderSchema, PaymentVerifySchema

payment_bp = Blueprint("payments", __name__, url_prefix="/api/payments")


@payment_bp.post("/create-order")
@auth_required
def create_order():
    try:
        payload = PaymentCreateOrderSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    booking = Booking.query.get(payload["booking_id"])
    if not booking:
        return error("Booking not found.", status=404)

    try:
        payment, checkout_payload = create_payment_order(booking, g.current_user, payload["payment_method"])
    except PermissionError as exc:
        return error(str(exc), status=403)
    except ValueError as exc:
        return error(str(exc), status=400)

    return created(
        {"payment": payment.to_dict(), "checkout": checkout_payload},
        "Payment order created.",
    )


@payment_bp.post("/verify")
@auth_required
def verify_payment():
    try:
        payload = PaymentVerifySchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    try:
        payment = verify_and_capture_payment(
            gateway_order_id=payload["gateway_order_id"],
            transaction_id=payload["transaction_id"],
            signature=payload["signature"],
            user=g.current_user,
            simulate_failure=payload.get("simulate_failure", False),
        )
    except LookupError as exc:
        return error(str(exc), status=404)
    except PermissionError as exc:
        return error(str(exc), status=403)
    except ValueError as exc:
        return error(str(exc), status=400)

    return ok(
        {"payment": payment.to_dict(), "booking": payment.booking.to_dict()},
        "Payment verified and booking confirmed.",
    )


@payment_bp.get("/history")
@auth_required
def payment_history():
    payments = (
        Payment.query.filter_by(user_id=g.current_user.id)
        .order_by(Payment.created_at.desc())
        .all()
    )
    return ok({"payments": [p.to_dict() for p in payments]})


@payment_bp.post("/<int:payment_id>/refund")
@admin_required
def refund_payment(payment_id: int):
    payment = Payment.query.get(payment_id)
    if not payment:
        return error("Payment not found.", status=404)
    body = request.get_json(silent=True) or {}
    reason = (body.get("reason") or "Admin refund").strip()
    amount = body.get("amount")
    try:
        ref = process_refund(payment, g.current_user, amount=amount, reason=reason)
    except ValueError as exc:
        return error(str(exc), status=400)
    return ok({"refund": ref.to_dict(), "payment": payment.to_dict()}, "Refund processed.")
