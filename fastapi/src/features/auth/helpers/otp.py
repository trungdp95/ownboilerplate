import random
import string
from datetime import datetime, timezone, timedelta

from app.core.exceptions import AppException

# In-memory OTP store: {email: {otp, expires_at, user_id, last_sent_at}}
# Production nên dùng Redis
_otp_store: dict = {}
_OTP_RESEND_COOLDOWN_SECONDS = 60


async def issue_otp(user, email: str) -> None:
    now = datetime.now(timezone.utc)
    existing = _otp_store.get(email)
    if existing:
        elapsed = (now - existing.get("last_sent_at", now)).total_seconds()
        if elapsed < _OTP_RESEND_COOLDOWN_SECONDS:
            wait = int(_OTP_RESEND_COOLDOWN_SECONDS - elapsed)
            raise AppException(
                code="OTP_COOLDOWN",
                message=f"Vui lòng đợi {wait}s trước khi yêu cầu gửi lại OTP",
                status_code=429,
            )

    otp = ''.join(random.choices(string.digits, k=6))
    _otp_store[email] = {
        "otp":          otp,
        "expires_at":   now + timedelta(minutes=10),
        "user_id":      user.id,
        "last_sent_at": now,
    }

    from app.features.auth.helpers.email import send_otp_email
    await send_otp_email(email, otp, user.full_name or "bạn")


def get_otp_entry(email: str) -> dict | None:
    return _otp_store.get(email)


def delete_otp_entry(email: str):
    _otp_store.pop(email, None)
