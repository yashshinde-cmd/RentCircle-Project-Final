from functools import wraps
from flask import g
from app.middleware.authentication import auth_required
from app.utils.responses import error


def roles_required(*allowed_roles: str):
    def decorator(fn):
        @wraps(fn)
        @auth_required
        def wrapper(*args, **kwargs):
            user = g.current_user
            if user.role not in allowed_roles:
                return error("You do not have permission to perform this action.", status=403)
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def admin_required(fn):
    return roles_required("admin")(fn)


def verified_student_required(fn):
    @wraps(fn)
    @auth_required
    def wrapper(*args, **kwargs):
        user = g.current_user
        if user.role == "admin":
            return fn(*args, **kwargs)
        if not user.is_verified_student:
            return error(
                "Only verified students can publish rental listings. Please complete student verification first.",
                status=403,
            )
        return fn(*args, **kwargs)

    return wrapper
