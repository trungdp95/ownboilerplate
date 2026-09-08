import hashlib
import os
import secrets
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

import bcrypt
import httpx
import jwt
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from core.config.jwt import (
    JWT_ALGORITHM,
    JWT_EXPIRES_SECONDS,
    JWT_SECRET,
    REFRESH_TOKEN_TTL_MS,
)
from features.auth.models.access_token_model import revoke_access_token
from features.auth.models.auth_model import (
    create_google_user,
    create_password_reset_otp,
    create_user_with_verification,
    fetch_current_user,
    find_google_login_user,
    find_real_user_by_email,
    find_real_user_by_phone,
    find_real_user_by_username,
    find_refresh_token,
    find_user_by_email,
    find_user_for_login,
    find_user_for_resend,
    find_valid_email_token,
    find_valid_otp,
    is_email_verified,
    mark_email_verified,
    mark_otp_used,
    replace_verification_token,
    revoke_all_user_refresh_tokens,
    revoke_refresh_token,
    save_refresh_token,
    touch_user_updated_at,
    update_password,
)
from features.auth.models.login_log_model import record_login
from shared.helpers.errors import (
    BadRequestError,
    ConflictError,
    ForbiddenError,
    UnauthorizedError,
)

# NOTE: Email service needs to be implemented
# from core.services.email import send_verification_email, send_otp_email

# ── Token helpers ─────────────────────────────────────────────────────────────


def _sign_access_token(user: dict) -> str:
    now = int(time.time())
    return jwt.encode(
        {
            "id": user["id"],
            "role": user["role"],
            "type": "access",
            "jti": secrets.token_hex(16),
            "exp": now + JWT_EXPIRES_SECONDS,
            "iat": now,
        },
        JWT_SECRET,
        algorithm=JWT_ALGORITHM,
    )


async def _issue_refresh_token(user_id, db) -> str:
    raw = secrets.token_hex(64)
    token_hash = hashlib.sha256(raw.encode()).hexdigest()
    expires_at = _utcnow() + timedelta(milliseconds=REFRESH_TOKEN_TTL_MS)
    await save_refresh_token(user_id, token_hash, expires_at, db)
    return raw  # gửi raw về client; DB chỉ lưu hash


def _phone_digits(phone: Any) -> int:
    return int("".join(ch for ch in str(phone) if ch.isdigit()))


def _account_type_from_role(role: Any) -> str:
    """user_profiles.account_type is NOT NULL ('buyer' | 'agent'). Map it from role;
    apps with more roles can override this mapping."""
    return "agent" if str(role or "").strip().upper() == "AGENT" else "buyer"


def _utcnow() -> datetime:
    """Naive UTC 'now'. Auth token tables use TIMESTAMP (without time zone) and
    asyncpg rejects tz-aware datetimes for those columns."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _as_aware(dt):
    """Normalize a datetime coming from a naive TIMESTAMP column to tz-aware UTC
    so it can be compared with datetime.now(timezone.utc)."""
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


_google_http = google_requests.Request()


# ── Public flows ──────────────────────────────────────────────────────────────


async def register(data: dict, db) -> dict:
    # Check if email is used by a REAL user
    if await find_real_user_by_email(data["email"], db):
        raise ConflictError("Email đã được sử dụng.")

    # Check if username is used by a REAL user
    username = data.get("username")
    if username and await find_real_user_by_username(username, db):
        raise ConflictError("Tên người dùng đã tồn tại.")

    # Check if phone is used by a REAL user
    phone = data.get("phone")
    if phone:
        phone_digits = _phone_digits(phone)
        if await find_real_user_by_phone(phone_digits, db):
            raise ConflictError("Số điện thoại đã được sử dụng.")

    password_hash = bcrypt.hashpw(data["password"].encode(), bcrypt.gensalt(rounds=12)).decode()
    role = data.get("role", "BUYER")
    user, verify_token = await create_user_with_verification({
        "email": data["email"],
        "password_hash": password_hash,
        "role": role,
        "username": username,
        "phone": _phone_digits(phone) if phone else None,
        "full_name": data["full_name"],
        "province_code": data.get("province_code"),
        "account_type": _account_type_from_role(role),
    }, db)

    # NOTE: Implement email sending
    # email_sent = await send_verification_email(data["email"], data["full_name"], verify_token)
    email_sent = False

    return {
        "message": "Đăng ký thành công. Vui lòng kiểm tra email để xác nhận tài khoản.",
        "user": {**user, "full_name": data["full_name"], "phone": phone, "avatar_url": None},
        "email_verification_required": True,
        "email_sent": email_sent,
    }


async def login(identifier: str, password: str, request, db) -> dict:
    user = await find_user_for_login(identifier, db)
    if not user:
        raise UnauthorizedError("Thông tin đăng nhập không đúng.")

    if not user.get("password_hash"):
        raise ForbiddenError("Tài khoản này đăng ký bằng Google. Vui lòng đăng nhập bằng Google.")
    if not await is_email_verified(user["id"], db):
        err = ForbiddenError("Tài khoản chưa được xác nhận. Vui lòng kiểm tra email để xác nhận.")
        err.email_not_verified = True
        raise err
    if not bcrypt.checkpw(password.encode(), user["password_hash"].encode()):
        raise UnauthorizedError("Thông tin đăng nhập không đúng.")
    # Kiểm tra status SAU khi đã xác minh mật khẩu và trả lỗi chung giống
    # "sai mật khẩu" — không lộ tài khoản đang bị banned cho kẻ dò password.
    if user.get("status") != "ACTIVE":
        raise UnauthorizedError("Thông tin đăng nhập không đúng.")

    await touch_user_updated_at(user["id"], db)
    safe_user = {k: v for k, v in user.items() if k != "password_hash"}
    access_token = _sign_access_token(user)
    refresh_token = await _issue_refresh_token(user["id"], db)

    # Record login (không làm sập login khi log lỗi)
    try:
        await record_login(user["id"], request, "password", db)
    except Exception:
        pass

    return {"token": access_token, "refresh_token": refresh_token, "user": safe_user}


async def google_auth(credential: str, db) -> dict:
    try:
        info = id_token.verify_oauth2_token(
            credential, _google_http, audience=os.environ.get("GOOGLE_CLIENT_ID")
        )
    except Exception:
        # malformed / expired / wrong-audience token → client error, not a 500
        raise UnauthorizedError("Xác thực Google không hợp lệ. Vui lòng thử lại.")
    email = info.get("email")
    if not email:
        raise BadRequestError("Không lấy được email từ Google.")

    user = await find_google_login_user(email, info.get("picture"), db)
    if not user:
        pending_token = jwt.encode(
            {
                "purpose": "google_signup",
                "email": email,
                "name": info.get("name"),
                "picture": info.get("picture"),
                "exp": int(time.time()) + 15 * 60,
            },
            JWT_SECRET,
            algorithm=JWT_ALGORITHM,
        )
        return {
            "needs_registration": True,
            "pending_token": pending_token,
            "email": email,
            "name": info.get("name"),
            "picture": info.get("picture"),
        }
    if user.get("status") != "ACTIVE":
        raise ForbiddenError("Tài khoản đã bị vô hiệu hoá.")

    access_token = _sign_access_token(user)
    refresh_token = await _issue_refresh_token(user["id"], db)
    return {"token": access_token, "refresh_token": refresh_token, "user": user}


async def complete_google_signup(data: dict, db) -> dict:
    try:
        payload = jwt.decode(data.get("pending_token", ""), JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.InvalidTokenError:
        raise BadRequestError("Yêu cầu đăng ký đã hết hạn, vui lòng đăng nhập lại với Google.")
    if payload.get("purpose") != "google_signup":
        raise BadRequestError("Yêu cầu đăng ký không hợp lệ.")

    phone = data.get("phone")
    if not phone:
        raise BadRequestError("Vui lòng nhập số điện thoại.")
    phone_digits = _phone_digits(phone)
    if await find_real_user_by_phone(phone_digits, db):
        raise ConflictError("Số điện thoại đã được sử dụng.")
    username = data.get("username")
    if username and await find_real_user_by_username(username, db):
        raise ConflictError("Tên người dùng đã tồn tại.")

    role = data.get("role", "BUYER")
    user = await create_google_user({
        "email": payload["email"],
        "full_name": data["full_name"],
        "avatar_url": payload.get("picture"),
        "phone": phone_digits,
        "role": role,
        "username": username,
        "province_code": data.get("province_code"),
        "account_type": _account_type_from_role(role),
    }, db)

    access_token = _sign_access_token(user)
    refresh_token = await _issue_refresh_token(user["id"], db)
    return {"token": access_token, "refresh_token": refresh_token, "user": user}


async def google_auth_code(code: str, redirect_uri: str, db) -> dict:
    """Authorization code flow: exchange code for id_token, then authenticate."""
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": os.environ.get("GOOGLE_CLIENT_ID"),
                "client_secret": os.environ.get("GOOGLE_CLIENT_SECRET"),
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
        )
        token_data = resp.json()

    if resp.status_code != 200 or "id_token" not in token_data:
        print("[googleAuthCode] token exchange failed:", token_data)
        raise BadRequestError("Không thể xác thực với Google. Vui lòng thử lại.")

    # Reuse existing verification logic
    return await google_auth(token_data["id_token"], db)


async def forgot_password(email: str, db) -> None:
    user = await find_user_by_email(email, db)
    if not user:
        return  # không tiết lộ email có tồn tại hay không
    otp = str(secrets.randbelow(900000) + 100000)
    await create_password_reset_otp(user["id"], otp, db)
    # NOTE: Implement email sending
    # await send_otp_email(email, otp)


async def reset_password(email: str, otp: str, new_password: str, db) -> dict:
    token_row = await find_valid_otp(email, otp, db)
    if not token_row:
        raise BadRequestError("Mã OTP không đúng hoặc đã hết hạn.")
    password_hash = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt(rounds=12)).decode()
    await update_password(token_row["user_id"], password_hash, db)
    await mark_otp_used(token_row["id"], db)
    return {"message": "Đặt lại mật khẩu thành công."}


async def verify_email(token: str, db) -> dict:
    row = await find_valid_email_token(token, db)
    if not row:
        raise BadRequestError("Token không hợp lệ hoặc đã hết hạn.")
    await mark_email_verified(row["user_id"], token, db)
    return {"message": "Email đã được xác nhận thành công. Bây giờ bạn có thể đăng nhập."}


async def resend_verification(email: str, db) -> dict | None:
    user = await find_user_for_resend(email, db)
    if not user:
        return None  # không tiết lộ email có tồn tại hay không
    if user["email_verified"]:
        return {"alreadyVerified": True}
    verify_token = await replace_verification_token(user["id"], db)
    # NOTE: Implement email sending
    # await send_verification_email(email, user.get("full_name") or "Người dùng", verify_token)
    return None


async def get_me(user_id, db):
    return await fetch_current_user(user_id, db)


async def refresh_access_token(raw_refresh_token: str, db) -> dict:
    token_hash = hashlib.sha256(raw_refresh_token.encode()).hexdigest()
    row = await find_refresh_token(token_hash, db)

    if not row:
        raise UnauthorizedError("Refresh token không hợp lệ.")
    if row.get("revoked_at"):
        raise UnauthorizedError("Refresh token đã bị thu hồi.")
    if _as_aware(row["expires_at"]) < datetime.now(timezone.utc):
        raise UnauthorizedError("Refresh token đã hết hạn.")

    # Rotate: thu hồi token cũ, cấp token mới
    await revoke_refresh_token(token_hash, db)
    user = await fetch_current_user(row["user_id"], db)
    if not user or user.get("status") != "ACTIVE":
        raise ForbiddenError("Tài khoản không hợp lệ.")

    access_token = _sign_access_token(user)
    new_refresh_token = await _issue_refresh_token(user["id"], db)
    return {"token": access_token, "refresh_token": new_refresh_token}


# ── Logout ────────────────────────────────────────────────────────────────────


async def _revoke_access_token_if_present(raw_access_token: Optional[str], db) -> None:
    """Revoke access token ngay lập tức (jti blacklist) — không để token sống sót
    tới hết TTL sau khi user đã logout. Token hết hạn/giả → bỏ qua im lặng."""
    if not raw_access_token:
        return
    try:
        payload = jwt.decode(raw_access_token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        jti = payload.get("jti")
        if jti:
            expires_at = (
                datetime.fromtimestamp(payload["exp"], tz=timezone.utc).replace(tzinfo=None)
                if payload.get("exp")
                else _utcnow() + timedelta(minutes=15)
            )
            await revoke_access_token(payload.get("id"), jti, expires_at, db)
    except Exception:
        # access token đã hết hạn/không hợp lệ → không cần thu hồi.
        pass


async def logout_user(raw_refresh_token: Optional[str], raw_access_token: Optional[str], db) -> None:
    if raw_refresh_token:
        token_hash = hashlib.sha256(raw_refresh_token.encode()).hexdigest()
        await revoke_refresh_token(token_hash, db)
    await _revoke_access_token_if_present(raw_access_token, db)


async def logout_all_user(user_id, raw_access_token: Optional[str], db) -> None:
    """Đăng xuất khỏi MỌI thiết bị: thu hồi toàn bộ refresh token + access token
    đang được dùng. Các access token đã phát hành trước đó hết hạn trong 15 phút."""
    await revoke_all_user_refresh_tokens(user_id, db)
    await _revoke_access_token_if_present(raw_access_token, db)
