import uuid
from datetime import date, datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from flask import current_app
from app.extensions import db
from app.models import Booking, Product, ProductAvailability, User
from app.services.notification_service import create_notification

BLOCKING_BOOKING_STATUSES = {"confirmed", "active", "return_requested"}


def _money(val) -> Decimal:
    return Decimal(str(val)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def calculate_booking_quote(product: Product, start_date: date, end_date: date) -> dict:
    if end_date < start_date:
        raise ValueError("End date must be on or after start date.")
    days = (end_date - start_date).days + 1
    daily_rate = _money(product.daily_price)

    if days >= 7 and product.weekly_price is not None and float(product.weekly_price) > 0:
        weeks = days // 7
        rem_days = days % 7
        subtotal = _money(Decimal(weeks) * _money(product.weekly_price) + Decimal(rem_days) * daily_rate)
    else:
        subtotal = _money(daily_rate * Decimal(days))

    fee_rate = Decimal(str(current_app.config.get("SECURITY_PLATFORM_FEE_RATE", 0.05)))
    service_fee = _money(subtotal * fee_rate)
    deposit = _money(product.security_deposit)
    total = _money(subtotal + service_fee + deposit)
    return {
        "duration_days": days,
        "daily_rate": daily_rate,
        "rental_subtotal": subtotal,
        "service_fee": service_fee,
        "security_deposit": deposit,
        "total_amount": total,
    }


def check_product_availability(
    product_id: int,
    start_date: date,
    end_date: date,
    exclude_booking_id: int | None = None,
) -> tuple[bool, str | None]:
    product = Product.query.get(product_id)
    if not product or product.approval_status != "approved" or not product.is_available:
        return False, "This product is currently unavailable for rent."

    if product.available_from and start_date < product.available_from:
        return False, f"Product is available starting {product.available_from.isoformat()}."
    if product.available_to and end_date > product.available_to:
        return False, f"Product is only available through {product.available_to.isoformat()}."

    # Check overlapping confirmed/active bookings
    q = Booking.query.filter(
        Booking.product_id == product_id,
        Booking.status.in_(BLOCKING_BOOKING_STATUSES),
        Booking.start_date <= end_date,
        Booking.end_date >= start_date,
    )
    if exclude_booking_id is not None:
        q = q.filter(Booking.id != exclude_booking_id)
    if q.first():
        return False, "Selected dates overlap with an existing confirmed rental."

    # Check owner manual blocks
    blk_q = ProductAvailability.query.filter(
        ProductAvailability.product_id == product_id,
        ProductAvailability.start_date <= end_date,
        ProductAvailability.end_date >= start_date,
    )
    if exclude_booking_id is not None:
        blk_q = blk_q.filter(
            (ProductAvailability.booking_id.is_(None)) | (ProductAvailability.booking_id != exclude_booking_id)
        )
    if blk_q.first():
        return False, "Selected dates are blocked by the product owner."

    return True, None


def create_booking(renter: User, data: dict) -> Booking:
    product_id = data["product_id"]
    start_date = data["start_date"]
    end_date = data["end_date"]

    if start_date < date.today():
        raise ValueError("Start date cannot be in the past.")

    # Use row-level lock on product inside transaction (supported on MySQL InnoDB; safe no-op on SQLite)
    product = db.session.query(Product).filter_by(id=product_id).with_for_update().first()
    if not product:
        raise LookupError("Product not found.")
    if product.approval_status != "approved":
        raise ValueError("Only admin-approved listings can be booked.")
    if product.owner_id == renter.id:
        raise ValueError("You cannot rent your own product.")

    available, reason = check_product_availability(product.id, start_date, end_date)
    if not available:
        raise ValueError(reason or "Product is not available for the selected dates.")

    quote = calculate_booking_quote(product, start_date, end_date)
    year = datetime.now(timezone.utc).year
    booking_code = f"RC-{year}-{uuid.uuid4().hex[:6].upper()}"

    booking = Booking(
        booking_code=booking_code,
        product_id=product.id,
        renter_id=renter.id,
        owner_id=product.owner_id,
        start_date=start_date,
        end_date=end_date,
        duration_days=quote["duration_days"],
        daily_rate=quote["daily_rate"],
        rental_subtotal=quote["rental_subtotal"],
        service_fee=quote["service_fee"],
        security_deposit=quote["security_deposit"],
        total_amount=quote["total_amount"],
        status="pending",
        payment_status="unpaid",
        pickup_location=(data.get("pickup_location") or product.campus_location).strip(),
        renter_name=data["renter_name"].strip(),
        renter_email=data["renter_email"].strip().lower(),
        renter_phone=(data.get("renter_phone") or renter.phone or "").strip() or None,
        notes=(data.get("notes") or "").strip() or None,
    )
    db.session.add(booking)
    db.session.flush()

    create_notification(
        user_id=product.owner_id,
        title="New Rental Request",
        message=f"{renter.full_name} requested {product.title} ({start_date} to {end_date}).",
        category="booking",
        link="/dashboard",
    )
    db.session.commit()
    return booking


def _release_availability_block(booking_id: int) -> None:
    ProductAvailability.query.filter_by(booking_id=booking_id).delete()


def _reserve_availability_block(booking: Booking) -> None:
    _release_availability_block(booking.id)
    db.session.add(
        ProductAvailability(
            product_id=booking.product_id,
            start_date=booking.start_date,
            end_date=booking.end_date,
            reason="booked",
            booking_id=booking.id,
        )
    )


def transition_booking(booking: Booking, actor: User, action: str, reason: str | None = None) -> Booking:
    is_owner = actor.id == booking.owner_id
    is_renter = actor.id == booking.renter_id
    is_admin = actor.role == "admin"

    if action == "accept":
        if not (is_owner or is_admin):
            raise PermissionError("Only the product owner can accept this booking.")
        if booking.status != "pending":
            raise ValueError(f"Cannot accept a booking in '{booking.status}' status.")
        # Re-verify no overlap under lock before confirming
        available, err = check_product_availability(
            booking.product_id, booking.start_date, booking.end_date, exclude_booking_id=booking.id
        )
        if not available:
            raise ValueError(err or "Dates are no longer available.")
        booking.status = "confirmed"
        _reserve_availability_block(booking)
        create_notification(
            user_id=booking.renter_id,
            title="Booking Confirmed!",
            message=f"Your rental for {booking.product.title} ({booking.booking_code}) has been accepted.",
            category="booking",
            link="/dashboard",
        )

    elif action == "reject":
        if not (is_owner or is_admin):
            raise PermissionError("Only the product owner can reject this booking.")
        if booking.status not in {"pending", "confirmed"}:
            raise ValueError(f"Cannot reject a booking in '{booking.status}' status.")
        booking.status = "rejected"
        booking.cancellation_reason = (reason or "Declined by owner").strip()
        _release_availability_block(booking.id)
        create_notification(
            user_id=booking.renter_id,
            title="Booking Declined",
            message=f"Your request for {booking.product.title} was declined. {booking.cancellation_reason}",
            category="booking",
            link="/dashboard",
        )

    elif action == "start":
        if not (is_owner or is_admin):
            raise PermissionError("Only the owner can mark pickup/handover active.")
        if booking.status != "confirmed":
            raise ValueError("Booking must be confirmed before starting.")
        booking.status = "active"
        create_notification(
            user_id=booking.renter_id,
            title="Rental Active",
            message=f"Enjoy your {booking.product.title}! Return due {booking.end_date.isoformat()}.",
            category="booking",
            link="/dashboard",
        )

    elif action == "request_return":
        if not (is_renter or is_admin):
            raise PermissionError("Only the renter can request a return.")
        if booking.status not in {"confirmed", "active"}:
            raise ValueError("Return can only be requested for confirmed or active rentals.")
        booking.status = "return_requested"
        create_notification(
            user_id=booking.owner_id,
            title="Return Requested",
            message=f"{booking.renter_name} requested to return {booking.product.title} ({booking.booking_code}).",
            category="booking",
            link="/dashboard",
        )

    elif action == "complete":
        if not (is_owner or is_admin):
            raise PermissionError("Only the owner or admin can complete a rental.")
        if booking.status not in {"confirmed", "active", "return_requested"}:
            raise ValueError(f"Cannot complete a booking in '{booking.status}' status.")
        booking.status = "completed"
        _release_availability_block(booking.id)
        if booking.product:
            booking.product.rentals_count = (booking.product.rentals_count or 0) + 1
        create_notification(
            user_id=booking.renter_id,
            title="Rental Completed",
            message=f"Thanks for renting {booking.product.title}! Leave a review to help fellow students.",
            category="review",
            link=f"/products/{booking.product_id}",
        )

    elif action == "cancel":
        if not (is_renter or is_owner or is_admin):
            raise PermissionError("Not authorized to cancel this booking.")
        if booking.status in {"completed", "cancelled", "rejected"}:
            raise ValueError(f"Cannot cancel a booking in '{booking.status}' status.")
        booking.status = "cancelled"
        booking.cancellation_reason = (reason or "Cancelled by user").strip()
        _release_availability_block(booking.id)
        notify_uid = booking.owner_id if is_renter else booking.renter_id
        create_notification(
            user_id=notify_uid,
            title="Booking Cancelled",
            message=f"Booking {booking.booking_code} for {booking.product.title} was cancelled.",
            category="booking",
            link="/dashboard",
        )

    else:
        raise ValueError(f"Unsupported booking action '{action}'.")

    db.session.commit()
    return booking
