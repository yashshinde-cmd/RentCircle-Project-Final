import uuid
from datetime import datetime, timezone
from decimal import Decimal
from flask import current_app
from app.extensions import db
from app.models import Booking, Payment, Refund, ProductAvailability, User
from app.services.notification_service import create_notification, log_admin_action
from app.services.booking_service import check_product_availability
from app.utils.security import compute_payment_signature, verify_payment_signature


def create_payment_order(booking: Booking, user: User, payment_method: str = "upi") -> tuple[Payment, dict]:
    if booking.renter_id != user.id and user.role != "admin":
        raise PermissionError("You are not authorized to pay for this booking.")
    if booking.payment_status == "paid":
        raise ValueError("This booking has already been paid.")
    if booking.status in {"cancelled", "rejected"}:
        raise ValueError("Cannot pay for a cancelled or rejected booking.")

    # Never trust frontend amount — always pull from server-calculated booking record
    order_id = f"rc_ord_{uuid.uuid4().hex[:14]}"
    provider = current_app.config.get("PAYMENT_GATEWAY_PROVIDER", "demo_hmac")

    payment = Payment(
        booking_id=booking.id,
        user_id=booking.renter_id,
        gateway_order_id=order_id,
        provider=provider,
        payment_method=payment_method,
        rental_amount=booking.rental_subtotal,
        deposit_amount=booking.security_deposit,
        service_fee=booking.service_fee,
        total_amount=booking.total_amount,
        currency="USD",
        status="created",
        is_simulated=(provider == "demo_hmac"),
    )
    db.session.add(payment)
    db.session.commit()

    # In demo_hmac sandbox mode, provide a signed server-side payload the checkout demo UI submits back
    # for strict HMAC verification on /api/payments/verify. In real Razorpay/Stripe mode, the gateway signs it.
    demo_tx_id = f"TXN-{uuid.uuid4().hex[:10].upper()}"
    amount_str = f"{Decimal(str(payment.total_amount)):.2f}"
    checkout_payload = {
        "gateway_key_id": current_app.config.get("PAYMENT_GATEWAY_KEY_ID"),
        "gateway_order_id": order_id,
        "amount": float(payment.total_amount),
        "currency": payment.currency,
        "is_simulated": payment.is_simulated,
    }
    if payment.is_simulated:
        checkout_payload["demo_transaction_id"] = demo_tx_id
        checkout_payload["demo_signature"] = compute_payment_signature(order_id, demo_tx_id, amount_str)

    return payment, checkout_payload


def verify_and_capture_payment(
    gateway_order_id: str,
    transaction_id: str,
    signature: str,
    user: User,
    simulate_failure: bool = False,
) -> Payment:
    payment = Payment.query.filter_by(gateway_order_id=gateway_order_id).first()
    if not payment:
        raise LookupError("Payment order not found.")
    if payment.user_id != user.id and user.role != "admin":
        raise PermissionError("Unauthorized payment verification attempt.")
    if payment.status == "succeeded":
        return payment

    booking = db.session.query(Booking).filter_by(id=payment.booking_id).with_for_update().first()
    if not booking:
        raise LookupError("Associated booking not found.")

    if simulate_failure:
        payment.status = "failed"
        payment.failure_reason = "Payment declined during simulated gateway checkout."
        booking.payment_status = "failed"
        db.session.commit()
        raise ValueError("Payment failed. No amount was charged.")

    amount_str = f"{Decimal(str(payment.total_amount)):.2f}"
    if not verify_payment_signature(gateway_order_id, transaction_id, amount_str, signature):
        payment.status = "failed"
        payment.signature_verified = False
        payment.failure_reason = "Invalid payment signature detected."
        booking.payment_status = "failed"
        db.session.commit()
        raise PermissionError("Payment signature verification failed.")

    # Ensure dates are still free inside the same transaction
    available, err = check_product_availability(
        booking.product_id, booking.start_date, booking.end_date, exclude_booking_id=booking.id
    )
    if not available:
        payment.status = "failed"
        payment.failure_reason = f"Dates no longer available: {err}"
        booking.payment_status = "failed"
        db.session.commit()
        raise ValueError(err or "Product dates are no longer available.")

    payment.transaction_id = transaction_id
    payment.signature_verified = True
    payment.status = "succeeded"
    payment.paid_at = datetime.now(timezone.utc).replace(tzinfo=None)

    booking.payment_status = "paid"
    if booking.status == "pending":
        booking.status = "confirmed"
        ProductAvailability.query.filter_by(booking_id=booking.id).delete()
        db.session.add(
            ProductAvailability(
                product_id=booking.product_id,
                start_date=booking.start_date,
                end_date=booking.end_date,
                reason="booked",
                booking_id=booking.id,
            )
        )

    create_notification(
        user_id=booking.renter_id,
        title="Payment Confirmed",
        message=f"Payment of ${amount_str} verified for booking {booking.booking_code}.",
        category="payment",
        link=f"/confirmation/{booking.booking_code}",
    )
    create_notification(
        user_id=booking.owner_id,
        title="Booking Paid & Confirmed",
        message=f"{booking.renter_name} paid for {booking.product.title} ({booking.booking_code}).",
        category="payment",
        link="/dashboard",
    )
    db.session.commit()
    return payment


def process_refund(payment: Payment, admin_user: User, amount: Decimal | None, reason: str) -> Refund:
    if payment.status != "succeeded":
        raise ValueError("Only succeeded payments can be refunded.")
    refund_amount = Decimal(str(amount)) if amount is not None else Decimal(str(payment.total_amount))
    if refund_amount <= 0 or refund_amount > Decimal(str(payment.total_amount)):
        raise ValueError("Invalid refund amount.")

    ref = Refund(
        payment_id=payment.id,
        booking_id=payment.booking_id,
        amount=refund_amount,
        reason=reason.strip(),
        status="processed",
        refund_ref=f"REF-{uuid.uuid4().hex[:10].upper()}",
        processed_by=admin_user.id,
    )
    db.session.add(ref)
    booking = Booking.query.get(payment.booking_id)
    if refund_amount >= Decimal(str(payment.total_amount)):
        payment.status = "refunded"
        if booking:
            booking.payment_status = "refunded"
    else:
        if booking:
            booking.payment_status = "partially_refunded"

    if booking:
        create_notification(
            user_id=booking.renter_id,
            title="Refund Processed",
            message=f"A refund of ${refund_amount:.2f} was issued for booking {booking.booking_code}.",
            category="payment",
            link="/dashboard",
        )
    log_admin_action(
        admin_id=admin_user.id,
        action="Issued Refund",
        target_type="payment",
        target_id=payment.id,
        target_label=payment.transaction_id or payment.gateway_order_id,
        details=f"${refund_amount:.2f} - {reason}",
    )
    db.session.commit()
    return ref
