from datetime import datetime, timezone
from app.extensions import db
from app.models import StudentVerification, User
from app.services.notification_service import create_notification, log_admin_action


def submit_verification(
    user: User,
    full_name: str,
    college_name: str,
    college_email: str,
    student_id: str,
    document_filename: str,
    document_mime: str,
) -> StudentVerification:
    # Mark any older pending submission as superseded by updating or creating new
    ver = StudentVerification(
        user_id=user.id,
        full_name=full_name.strip(),
        college_name=college_name.strip(),
        college_email=college_email.strip().lower(),
        student_id=student_id.strip(),
        document_filename=document_filename,
        document_mime=document_mime,
        status="pending",
    )
    db.session.add(ver)
    user.student_id = student_id.strip()
    user.college_name = college_name.strip()
    user.verification_status = "pending"

    create_notification(
        user_id=user.id,
        title="Verification Submitted",
        message="Your student ID verification is under review by our campus moderation team.",
        category="verification",
        link="/verification",
    )
    db.session.commit()
    return ver


def review_verification(
    verification_id: int,
    admin_user: User,
    decision: str,
    feedback: str | None = None,
) -> StudentVerification:
    if decision not in {"approved", "rejected", "info_requested"}:
        raise ValueError("Invalid verification decision.")

    ver = StudentVerification.query.get(verification_id)
    if not ver:
        raise LookupError("Verification request not found.")

    ver.status = decision
    ver.admin_feedback = (feedback or "").strip() or None
    ver.reviewed_by = admin_user.id
    ver.reviewed_at = datetime.now(timezone.utc).replace(tzinfo=None)

    student = User.query.get(ver.user_id)
    if student:
        student.verification_status = decision
        if decision == "approved":
            student.is_email_verified = True
            title = "Student Verification Approved"
            msg = "You're now a verified student on RentCircle! You can list products and earn on campus."
            action_label = "Approved Student"
        elif decision == "rejected":
            title = "Verification Rejected"
            msg = f"Your verification was rejected. {ver.admin_feedback or 'Please upload a clearer student ID and resubmit.'}"
            action_label = "Rejected Student"
        else:
            title = "More Information Requested"
            msg = f"Admin requested additional info for verification: {ver.admin_feedback or 'Please review and resubmit.'}"
            action_label = "Requested Info"

        create_notification(
            user_id=student.id,
            title=title,
            message=msg,
            category="verification",
            link="/verification",
        )
    else:
        action_label = f"Verification {decision}"

    log_admin_action(
        admin_id=admin_user.id,
        action=action_label,
        target_type="student_verification",
        target_id=ver.id,
        target_label=f"{ver.full_name} ({ver.student_id})",
        details=ver.admin_feedback,
    )
    db.session.commit()
    return ver
