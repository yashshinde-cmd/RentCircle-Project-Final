from flask import Blueprint, g
from sqlalchemy import func
from app.extensions import db
from app.middleware.authentication import auth_required
from app.middleware.authorization import admin_required
from app.models import (
    User,
    StudentVerification,
    Product,
    Booking,
    Payment,
    Notification,
    Complaint,
    AdminLog,
    Category,
)
from app.utils.responses import ok

dashboard_bp = Blueprint("dashboards", __name__, url_prefix="/api/dashboards")


@dashboard_bp.get("/student")
@auth_required
def student_dashboard():
    uid = g.current_user.id

    total_listings = Product.query.filter_by(owner_id=uid).count()
    approved_listings = Product.query.filter_by(owner_id=uid, approval_status="approved").count()
    pending_listings = Product.query.filter_by(owner_id=uid, approval_status="pending").count()

    active_rentals = Booking.query.filter(
        Booking.renter_id == uid,
        Booking.status.in_(["confirmed", "active", "return_requested"]),
    ).count()
    pending_requests = Booking.query.filter_by(owner_id=uid, status="pending").count()
    completed_rentals = Booking.query.filter(
        ((Booking.renter_id == uid) | (Booking.owner_id == uid)),
        Booking.status == "completed",
    ).count()

    total_earnings = (
        db.session.query(func.coalesce(func.sum(Booking.rental_subtotal), 0))
        .filter(
            Booking.owner_id == uid,
            Booking.payment_status == "paid",
            Booking.status.in_(["confirmed", "active", "return_requested", "completed"]),
        )
        .scalar()
    )

    my_rentals = (
        Booking.query.filter_by(renter_id=uid)
        .order_by(Booking.created_at.desc())
        .limit(10)
        .all()
    )
    incoming = (
        Booking.query.filter_by(owner_id=uid)
        .order_by(Booking.created_at.desc())
        .limit(10)
        .all()
    )
    my_listings = (
        Product.query.filter_by(owner_id=uid)
        .order_by(Product.created_at.desc())
        .limit(10)
        .all()
    )
    recent_notifications = (
        Notification.query.filter_by(user_id=uid)
        .order_by(Notification.created_at.desc())
        .limit(6)
        .all()
    )

    return ok(
        {
            "stats": {
                "total_listings": total_listings,
                "approved_listings": approved_listings,
                "pending_listings": pending_listings,
                "active_rentals": active_rentals,
                "pending_requests": pending_requests,
                "completed_rentals": completed_rentals,
                "total_earnings": round(float(total_earnings or 0), 2),
                "total_bookings": Booking.query.filter_by(renter_id=uid).count(),
            },
            "my_rentals": [b.to_dict() for b in my_rentals],
            "incoming_requests": [b.to_dict() for b in incoming],
            "my_listings": [p.to_dict() for p in my_listings],
            "recent_notifications": [n.to_dict() for n in recent_notifications],
        }
    )


@dashboard_bp.get("/admin")
@admin_required
def admin_dashboard():
    total_students = User.query.filter(User.role != "admin").count()
    verified_students = User.query.filter(User.role != "admin", User.verification_status == "approved").count()
    pending_verifications = StudentVerification.query.filter_by(status="pending").count()
    total_listings = Product.query.count()
    pending_approvals = Product.query.filter_by(approval_status="pending").count()
    active_rentals = Booking.query.filter(Booking.status.in_(["confirmed", "active", "return_requested"])).count()
    completed_rentals = Booking.query.filter_by(status="completed").count()
    open_complaints = Complaint.query.filter(Complaint.status.in_(["open", "investigating"])).count()

    total_transactions = (
        db.session.query(func.coalesce(func.sum(Payment.total_amount), 0))
        .filter(Payment.status == "succeeded")
        .scalar()
    )
    platform_revenue = (
        db.session.query(func.coalesce(func.sum(Payment.service_fee), 0))
        .filter(Payment.status == "succeeded")
        .scalar()
    )

    recent_logs = AdminLog.query.order_by(AdminLog.created_at.desc()).limit(10).all()

    # Category distribution for analytics chart
    cat_rows = (
        db.session.query(Category.name, func.count(Product.id))
        .outerjoin(Product, Product.category_id == Category.id)
        .group_by(Category.id, Category.name)
        .order_by(func.count(Product.id).desc())
        .all()
    )
    category_breakdown = [{"name": name, "count": int(cnt)} for name, cnt in cat_rows]

    # Booking status breakdown
    status_rows = (
        db.session.query(Booking.status, func.count(Booking.id))
        .group_by(Booking.status)
        .all()
    )
    booking_breakdown = [{"status": s, "count": int(cnt)} for s, cnt in status_rows]

    return ok(
        {
            "stats": {
                "total_students": total_students,
                "verified_students": verified_students,
                "pending_verifications": pending_verifications,
                "total_listings": total_listings,
                "pending_approvals": pending_approvals,
                "active_rentals": active_rentals,
                "completed_rentals": completed_rentals,
                "open_complaints": open_complaints,
                "total_bookings": Booking.query.count(),
                "total_transactions": round(float(total_transactions or 0), 2),
                "platform_revenue": round(float(platform_revenue or 0), 2),
            },
            "recent_logs": [l.to_dict() for l in recent_logs],
            "category_breakdown": category_breakdown,
            "booking_breakdown": booking_breakdown,
        }
    )
