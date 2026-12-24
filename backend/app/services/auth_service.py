from datetime import datetime, timedelta, timezone
from flask import current_app
from flask_jwt_extended import create_access_token, create_refresh_token, decode_token
from app.extensions import db, bcrypt
from app.models import User, RefreshToken, PasswordResetToken
from app.services.notification_service import create_notification
from app.utils.security import generate_secure_token, hash_token


def _utcnow_naive():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _issue_tokens(user: User, remember_me: bool = False) -> dict:
    refresh_delta = timedelta(days=30) if remember_me else current_app.config["JWT_REFRESH_TOKEN_EXPIRES"]
    additional_claims = {"role": user.role, "verified": user.is_verified_student}
    access_token = create_access_token(identity=str(user.id), additional_claims=additional_claims)
    refresh_token = create_refresh_token(
        identity=str(user.id),
        expires_delta=refresh_delta,
        additional_claims={"role": user.role},
    )
    decoded = decode_token(refresh_token)
    expires_at = datetime.fromtimestamp(decoded["exp"], tz=timezone.utc).replace(tzinfo=None)
    db.session.add(
        RefreshToken(
            user_id=user.id,
            jti=decoded["jti"],
            revoked=False,
            expires_at=expires_at,
        )
    )
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": int(current_app.config["JWT_ACCESS_TOKEN_EXPIRES"].total_seconds()),
    }


def register_user(data: dict) -> tuple[User, dict, str]:
    email = data["email"].strip().lower()
    if User.query.filter_by(email=email).first():
        raise ValueError("An account with this email already exists.")

    pw_hash = bcrypt.generate_password_hash(data["password"]).decode("utf-8")
    raw_verify_token = generate_secure_token(24)

    user = User(
        full_name=data["full_name"].strip(),
        email=email,
        password_hash=pw_hash,
        phone=(data.get("phone") or "").strip() or None,
        college_name=data["college_name"].strip(),
        campus_location=(data.get("campus_location") or f"{data['college_name'].strip()} Campus").strip(),
        student_id=(data.get("student_id") or "").strip() or None,
        role=data.get("role", "owner"),
        is_email_verified=False,
        email_verify_token_hash=hash_token(raw_verify_token),
        verification_status="unverified",
        avatar_url="/images/avatar-maya.png",
    )
    db.session.add(user)
    db.session.flush()

    create_notification(
        user_id=user.id,
        title="Welcome to RentCircle!",
        message="Complete student verification to unlock product listing and verified trust badges.",
        category="auth",
        link="/verification",
    )
    tokens = _issue_tokens(user)
    db.session.commit()
    return user, tokens, raw_verify_token


def login_user(email: str, password: str, remember_me: bool = False, admin_only: bool = False) -> tuple[User, dict]:
    from sqlalchemy import func, or_

    identifier = email.strip()
    normalized = identifier.lower()
    user = User.query.filter(
        or_(
            func.lower(User.email) == normalized,
            func.lower(User.username) == normalized,
        )
    ).first()
    now = _utcnow_naive()

    if not user:
        raise PermissionError("Invalid username/email or password.")

    if user.locked_until and user.locked_until > now:
        remaining = max(1, int((user.locked_until - now).total_seconds() // 60) + 1)
        raise PermissionError(f"Account temporarily locked after failed attempts. Try again in {remaining} minute(s).")

    if not bcrypt.check_password_hash(user.password_hash, password):
        user.failed_login_attempts += 1
        max_attempts = current_app.config.get("MAX_FAILED_LOGIN_ATTEMPTS", 5)
        if user.failed_login_attempts >= max_attempts:
            lock_mins = current_app.config.get("ACCOUNT_LOCKOUT_MINUTES", 15)
            user.locked_until = now + timedelta(minutes=lock_mins)
        db.session.commit()
        raise PermissionError("Invalid username/email or password.")

    if admin_only and user.role != "admin":
        raise PermissionError("Administrator privileges required for this portal.")

    if not user.is_active:
        raise PermissionError("Account is deactivated.")

    if user.is_suspended:
        raise PermissionError(f"Account is suspended. {user.suspension_reason or 'Contact campus support.'}")

    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now
    tokens = _issue_tokens(user, remember_me=remember_me)
    db.session.commit()
    return user, tokens


def refresh_user_tokens(user_id: int, old_jti: str) -> dict:
    stored = RefreshToken.query.filter_by(jti=old_jti, user_id=user_id).first()
    now = _utcnow_naive()
    if not stored or stored.revoked or stored.expires_at <= now:
        raise PermissionError("Refresh token is invalid or revoked.")
    user = User.query.get(user_id)
    if not user or not user.is_active or user.is_suspended:
        raise PermissionError("User account is unavailable.")

    # Rotate refresh token
    stored.revoked = True
    tokens = _issue_tokens(user)
    db.session.commit()
    return tokens


def revoke_refresh_token(jti: str | None) -> None:
    if not jti:
        return
    stored = RefreshToken.query.filter_by(jti=jti).first()
    if stored:
        stored.revoked = True
        db.session.commit()


def verify_email_token(raw_token: str) -> User:
    token_hash = hash_token(raw_token)
    user = User.query.filter_by(email_verify_token_hash=token_hash).first()
    if not user:
        raise ValueError("Invalid or expired email verification token.")
    user.is_email_verified = True
    user.email_verify_token_hash = None
    create_notification(
        user_id=user.id,
        title="Email Verified",
        message="Your email address has been verified successfully.",
        category="auth",
        link="/profile",
    )
    db.session.commit()
    return user


def create_password_reset(email: str) -> str | None:
    user = User.query.filter_by(email=email.strip().lower()).first()
    if not user:
        return None
    raw_token = generate_secure_token(32)
    expires_at = _utcnow_naive() + timedelta(hours=1)
    db.session.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            expires_at=expires_at,
        )
    )
    db.session.commit()
    return raw_token


def reset_password_with_token(raw_token: str, new_password: str) -> User:
    token_hash = hash_token(raw_token)
    record = PasswordResetToken.query.filter_by(token_hash=token_hash, used=False).first()
    now = _utcnow_naive()
    if not record or record.expires_at <= now:
        raise ValueError("Password reset token is invalid or expired.")
    user = User.query.get(record.user_id)
    if not user:
        raise ValueError("User not found.")

    user.password_hash = bcrypt.generate_password_hash(new_password).decode("utf-8")
    user.failed_login_attempts = 0
    user.locked_until = None
    record.used = True
    # Revoke all existing refresh tokens for safety
    RefreshToken.query.filter_by(user_id=user.id, revoked=False).update({"revoked": True})
    create_notification(
        user_id=user.id,
        title="Password Updated",
        message="Your password was reset successfully. Please sign in with your new password.",
        category="auth",
        link="/login",
    )
    db.session.commit()
    return user
