from functools import wraps
from flask import g
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app.models import User
from app.utils.responses import error


def get_current_user() -> User | None:
    if hasattr(g, "current_user") and g.current_user is not None:
        return g.current_user
    try:
        identity = get_jwt_identity()
    except RuntimeError:
        return None
    if identity is None:
        return None
    user = User.query.get(int(identity))
    g.current_user = user
    return user


def auth_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        identity = get_jwt_identity()
        user = User.query.get(int(identity)) if identity is not None else None
        if not user or not user.is_active:
            return error("Authentication required or account deactivated.", status=401)
        if user.is_suspended:
            return error(
                f"Your account is suspended. {user.suspension_reason or 'Contact campus support.'}",
                status=403,
            )
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper
