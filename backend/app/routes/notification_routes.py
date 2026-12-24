from flask import Blueprint, g
from app.extensions import db
from app.middleware.authentication import auth_required
from app.models import Notification
from app.utils.responses import ok, error

notification_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@notification_bp.get("")
@auth_required
def list_notifications():
    items = (
        Notification.query.filter_by(user_id=g.current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
        .all()
    )
    unread_count = Notification.query.filter_by(user_id=g.current_user.id, is_read=False).count()
    return ok({"notifications": [n.to_dict() for n in items], "unread_count": unread_count})


@notification_bp.post("/<int:notif_id>/read")
@auth_required
def mark_read(notif_id: int):
    notif = Notification.query.filter_by(id=notif_id, user_id=g.current_user.id).first()
    if not notif:
        return error("Notification not found.", status=404)
    notif.is_read = True
    db.session.commit()
    return ok({"notification": notif.to_dict()}, "Marked as read.")


@notification_bp.post("/read-all")
@auth_required
def mark_all_read():
    Notification.query.filter_by(user_id=g.current_user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return ok(None, "All notifications marked as read.")
