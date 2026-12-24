from flask import Blueprint, request, g, current_app
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from marshmallow import ValidationError
from app.extensions import limiter
from app.middleware.authentication import auth_required
from app.services.auth_service import (
    register_user,
    login_user,
    refresh_user_tokens,
    revoke_refresh_token,
    verify_email_token,
    create_password_reset,
    reset_password_with_token,
)
from app.utils.responses import ok, created, error
from app.utils.validators import (
    RegisterSchema,
    LoginSchema,
    ForgotPasswordSchema,
    ResetPasswordSchema,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
@limiter.limit("20 per hour")
def register():
    try:
        payload = RegisterSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    try:
        user, tokens, verify_token = register_user(payload)
    except ValueError as exc:
        return error(str(exc), status=409)

    resp = {
        "user": user.to_dict(include_private=True),
        **tokens,
    }
    if current_app.config.get("DEBUG") or current_app.config.get("TESTING"):
        resp["email_verification_token_demo"] = verify_token
    return created(resp, "Account created successfully. Please verify your email and student ID.")


@auth_bp.post("/login")
@limiter.limit("30 per minute")
def login():
    try:
        payload = LoginSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    try:
        user, tokens = login_user(
            payload["email"],
            payload["password"],
            remember_me=payload.get("remember_me", False),
            admin_only=False,
        )
    except PermissionError as exc:
        return error(str(exc), status=401)

    return ok({"user": user.to_dict(include_private=True), **tokens}, "Logged in successfully.")


@auth_bp.post("/admin/login")
@limiter.limit("15 per minute")
def admin_login():
    try:
        payload = LoginSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    try:
        user, tokens = login_user(
            payload["email"],
            payload["password"],
            remember_me=False,
            admin_only=True,
        )
    except PermissionError as exc:
        return error(str(exc), status=403)

    return ok({"user": user.to_dict(include_private=True), **tokens}, "Administrator login successful.")


@auth_bp.post("/refresh")
@jwt_required(refresh=True)
def refresh():
    user_id = int(get_jwt_identity())
    jti = get_jwt().get("jti")
    try:
        tokens = refresh_user_tokens(user_id, jti)
    except PermissionError as exc:
        return error(str(exc), status=401)
    return ok(tokens, "Token refreshed.")


@auth_bp.post("/logout")
@jwt_required(optional=True)
def logout():
    body = request.get_json(silent=True) or {}
    refresh_jti = body.get("refresh_jti")
    jwt_data = get_jwt()
    if refresh_jti:
        revoke_refresh_token(refresh_jti)
    elif jwt_data and jwt_data.get("type") == "refresh":
        revoke_refresh_token(jwt_data.get("jti"))
    return ok(None, "Logged out successfully.")


@auth_bp.get("/me")
@auth_required
def me():
    return ok({"user": g.current_user.to_dict(include_private=True)}, "Profile loaded.")


@auth_bp.post("/verify-email")
def verify_email():
    token = (request.get_json(silent=True) or {}).get("token", "").strip()
    if not token:
        return error("Verification token is required.", status=422)
    try:
        user = verify_email_token(token)
    except ValueError as exc:
        return error(str(exc), status=400)
    return ok({"user": user.to_dict(include_private=True)}, "Email verified successfully.")


@auth_bp.post("/forgot-password")
@limiter.limit("10 per hour")
def forgot_password():
    try:
        payload = ForgotPasswordSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    raw_token = create_password_reset(payload["email"])
    # Always return generic success message to prevent email enumeration
    data = {"sent": True}
    if raw_token and (current_app.config.get("DEBUG") or current_app.config.get("TESTING")):
        data["reset_token_demo"] = raw_token
    return ok(data, "If an account matches that email, a password reset link has been generated.")


@auth_bp.post("/reset-password")
@limiter.limit("10 per hour")
def reset_password():
    try:
        payload = ResetPasswordSchema().load(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return error("Validation failed.", status=422, errors=exc.messages)

    try:
        reset_password_with_token(payload["token"], payload["new_password"])
    except ValueError as exc:
        return error(str(exc), status=400)
    return ok(None, "Password reset successfully. You can now sign in.")
