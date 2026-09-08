import asyncpg
from fastapi import Depends, Request

from core.database.connection import get_db
from core.middleware.rate_limiters import email_limiter, login_limiter, otp_limiter
from features.auth.schemas.auth_schemas import (
    CompleteGoogleSignupRequest,
    ForgotPasswordRequest,
    GoogleAuthRequest,
    GoogleCodeRequest,
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    VerifyEmailRequest,
)
from features.auth.services import auth_service
from shared.helpers.errors import NotFoundError
from shared.helpers.request import get_bearer_token


@login_limiter
async def login(request: Request, body: LoginRequest, db: asyncpg.Connection = Depends(get_db)):
    return await auth_service.login(body.identifier, body.password, request, db)


async def logout(request: Request, body: LogoutRequest, db: asyncpg.Connection = Depends(get_db)):
    try:
        await auth_service.logout_user(body.refresh_token, get_bearer_token(request), db)
    except Exception:
        pass  # Ignore token expired
    return {"message": "Đăng xuất thành công."}


async def logout_all(request: Request, db: asyncpg.Connection = Depends(get_db)):
    try:
        await auth_service.logout_all_user(request.state.user["id"], get_bearer_token(request), db)
    except Exception:
        pass  # Ignore token expired
    return {"message": "Đã đăng xuất khỏi tất cả các thiết bị."}


@email_limiter
async def register(request: Request, body: RegisterRequest, db: asyncpg.Connection = Depends(get_db)):
    return await auth_service.register(body.model_dump(), db)


async def verify_email(body: VerifyEmailRequest, db: asyncpg.Connection = Depends(get_db)):
    return await auth_service.verify_email(body.token, db)


@email_limiter
async def forgot_password(request: Request, body: ForgotPasswordRequest, db: asyncpg.Connection = Depends(get_db)):
    await auth_service.forgot_password(body.email, db)
    return {"message": "Nếu email tồn tại, bạn sẽ nhận được mã OTP."}


@otp_limiter
async def reset_password(request: Request, body: ResetPasswordRequest, db: asyncpg.Connection = Depends(get_db)):
    return await auth_service.reset_password(body.email, body.otp, body.new_password, db)


@email_limiter
async def resend_verification(request: Request, body: ForgotPasswordRequest, db: asyncpg.Connection = Depends(get_db)):
    result = await auth_service.resend_verification(body.email, db)
    already_verified = bool(result and result.get("alreadyVerified"))
    return {
        "message": "Email đã được xác nhận." if already_verified else "Đã gửi lại email xác nhận."
    }


async def google_auth(body: GoogleAuthRequest, db: asyncpg.Connection = Depends(get_db)):
    return await auth_service.google_auth(body.credential, db)


async def complete_google_signup(body: CompleteGoogleSignupRequest, db: asyncpg.Connection = Depends(get_db)):
    return await auth_service.complete_google_signup(body.model_dump(), db)


async def google_auth_code(body: GoogleCodeRequest, db: asyncpg.Connection = Depends(get_db)):
    return await auth_service.google_auth_code(body.code, body.redirectUri, db)


async def refresh_access_token(body: RefreshRequest, db: asyncpg.Connection = Depends(get_db)):
    return await auth_service.refresh_access_token(body.refresh_token, db)


async def get_me(request: Request, db: asyncpg.Connection = Depends(get_db)):
    user = await auth_service.get_me(request.state.user["id"], db)
    if not user:
        raise NotFoundError("Không tìm thấy người dùng.")
    return {"user": user}
