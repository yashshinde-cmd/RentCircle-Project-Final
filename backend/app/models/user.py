from datetime import datetime, timezone
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    username = db.Column(db.String(64), unique=True, nullable=True, index=True)
    email = db.Column(db.String(190), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    phone = db.Column(db.String(30), nullable=True)
    college_name = db.Column(db.String(150), nullable=False, default="KBT College of Engineering, Nashik")
    campus_location = db.Column(db.String(150), nullable=False, default="Gangapur Road · KBTCOE Nashik")
    student_id = db.Column(db.String(64), nullable=True, index=True)
    avatar_url = db.Column(db.String(500), nullable=True)
    bio = db.Column(db.Text, nullable=True)

    # Roles: customer (renter), owner (lender - can also rent), admin (super admin)
    role = db.Column(db.String(20), nullable=False, default="owner", index=True)
    is_email_verified = db.Column(db.Boolean, nullable=False, default=False)
    email_verify_token_hash = db.Column(db.String(128), nullable=True)

    # Verification status mirrors latest StudentVerification
    verification_status = db.Column(db.String(20), nullable=False, default="unverified", index=True)
    # unverified | pending | approved | rejected | info_requested

    is_active = db.Column(db.Boolean, nullable=False, default=True)
    is_suspended = db.Column(db.Boolean, nullable=False, default=False, index=True)
    suspension_reason = db.Column(db.String(300), nullable=True)

    failed_login_attempts = db.Column(db.Integer, nullable=False, default=0)
    locked_until = db.Column(db.DateTime, nullable=True)
    last_login_at = db.Column(db.DateTime, nullable=True)

    rating_avg = db.Column(db.Float, nullable=False, default=0.0)
    rating_count = db.Column(db.Integer, nullable=False, default=0)

    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    verifications = db.relationship(
        "StudentVerification",
        back_populates="user",
        foreign_keys="StudentVerification.user_id",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )
    products = db.relationship(
        "Product",
        back_populates="owner",
        foreign_keys="Product.owner_id",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )
    refresh_tokens = db.relationship(
        "RefreshToken",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )
    password_reset_tokens = db.relationship(
        "PasswordResetToken",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )

    @property
    def is_verified_student(self) -> bool:
        return self.verification_status == "approved"

    def to_dict(self, include_private: bool = False) -> dict:
        data = {
            "id": self.id,
            "full_name": self.full_name,
            "username": self.username,
            "college_name": self.college_name,
            "campus_location": self.campus_location,
            "avatar_url": self.avatar_url,
            "bio": self.bio,
            "role": self.role,
            "verification_status": self.verification_status,
            "is_verified_student": self.is_verified_student,
            "rating_avg": round(self.rating_avg or 0.0, 2),
            "rating_count": self.rating_count,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_private:
            data.update(
                {
                    "email": self.email,
                    "phone": self.phone,
                    "student_id": self.student_id,
                    "is_email_verified": self.is_email_verified,
                    "is_active": self.is_active,
                    "is_suspended": self.is_suspended,
                    "suspension_reason": self.suspension_reason,
                    "last_login_at": self.last_login_at.isoformat() if self.last_login_at else None,
                }
            )
        return data


class StudentVerification(db.Model):
    __tablename__ = "student_verifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    full_name = db.Column(db.String(120), nullable=False)
    college_name = db.Column(db.String(150), nullable=False)
    college_email = db.Column(db.String(190), nullable=False)
    student_id = db.Column(db.String(64), nullable=False, index=True)
    document_filename = db.Column(db.String(255), nullable=False)
    document_mime = db.Column(db.String(100), nullable=True)

    status = db.Column(db.String(20), nullable=False, default="pending", index=True)
    # pending | approved | rejected | info_requested
    admin_feedback = db.Column(db.Text, nullable=True)
    reviewed_by = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reviewed_at = db.Column(db.DateTime, nullable=True)

    submitted_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    user = db.relationship("User", back_populates="verifications", foreign_keys=[user_id])
    reviewer = db.relationship("User", foreign_keys=[reviewed_by])

    def to_dict(self, include_document_url: bool = False) -> dict:
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "full_name": self.full_name,
            "college_name": self.college_name,
            "college_email": self.college_email,
            "student_id": self.student_id,
            "status": self.status,
            "admin_feedback": self.admin_feedback,
            "reviewed_by": self.reviewed_by,
            "reviewer_name": self.reviewer.full_name if self.reviewer else None,
            "reviewed_at": self.reviewed_at.isoformat() if self.reviewed_at else None,
            "submitted_at": self.submitted_at.isoformat() if self.submitted_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "has_document": bool(self.document_filename),
        }
        if include_document_url:
            data["document_url"] = f"/api/admin/verifications/{self.id}/document"
        return data


class RefreshToken(db.Model):
    __tablename__ = "refresh_tokens"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    jti = db.Column(db.String(64), unique=True, nullable=False, index=True)
    revoked = db.Column(db.Boolean, nullable=False, default=False, index=True)
    expires_at = db.Column(db.DateTime, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="refresh_tokens")


class PasswordResetToken(db.Model):
    __tablename__ = "password_reset_tokens"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    token_hash = db.Column(db.String(128), unique=True, nullable=False, index=True)
    used = db.Column(db.Boolean, nullable=False, default=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="password_reset_tokens")
