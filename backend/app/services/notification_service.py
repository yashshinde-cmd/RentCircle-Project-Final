from flask import request, has_request_context
from app.extensions import db
from app.models import Notification, AdminLog


def create_notification(
    user_id: int,
    title: str,
    message: str,
    category: str = "system",
    link: str | None = None,
    commit: bool = False,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        title=title[:140],
        message=message,
        category=category,
        link=link,
    )
    db.session.add(notif)
    if commit:
        db.session.commit()
    return notif


def log_admin_action(
    admin_id: int | None,
    action: str,
    target_type: str,
    target_id: int | None = None,
    target_label: str | None = None,
    details: str | None = None,
    commit: bool = False,
) -> AdminLog:
    ip = None
    if has_request_context():
        ip = request.headers.get("X-Forwarded-For", request.remote_addr)
    entry = AdminLog(
        admin_id=admin_id,
        action=action[:80],
        target_type=target_type[:50],
        target_id=target_id,
        target_label=(target_label or "")[:190] or None,
        details=details,
        ip_address=ip,
    )
    db.session.add(entry)
    if commit:
        db.session.commit()
    return entry
