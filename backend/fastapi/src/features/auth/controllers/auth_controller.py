from fastapi import Request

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
async def login(request: Request, body: LoginRequest):
    return await auth_service.login(body.identifier, body.password, request)


async def logout(request: Request, body: LogoutRequest):
    try:
        await auth_service.logout_user(body.refresh_token, get_bearer_token(request))
    except Exception:
        pass  # Ignore token expired
    return {"message": "Đăng xuất thành công."}


async def logout_all(request: Request):
    try:
        await auth_service.logout_all_user(request.state.user["id"], get_bearer_token(request))
    except Exception:
        pass  # Ignore token expired
    return {"message": "Đã đăng xuất khỏi tất cả các thiết bị."}


@email_limiter
async def register(request: Request, body: RegisterRequest):
    return await auth_service.register(body.model_dump())


async def verify_email(body: VerifyEmailRequest):
    return await auth_service.verify_email(body.token)


@email_limiter
async def forgot_password(request: Request, body: ForgotPasswordRequest):
    await auth_service.forgot_password(body.email)
    return {"message": "Nếu email tồn tại, bạn sẽ nhận được mã OTP."}


@otp_limiter
async def reset_password(request: Request, body: ResetPasswordRequest):
    return await auth_service.reset_password(body.email, body.otp, body.new_password)


@email_limiter
async def resend_verification(request: Request, body: ForgotPasswordRequest):
    result = await auth_service.resend_verification(body.email)
    already_verified = bool(result and result.get("alreadyVerified"))
    return {
        "message": "Email đã được xác nhận." if already_verified else "Đã gửi lại email xác nhận."
    }


async def google_auth(body: GoogleAuthRequest):
    return await auth_service.google_auth(body.credential)


async def complete_google_signup(body: CompleteGoogleSignupRequest):
    return await auth_service.complete_google_signup(body.model_dump())


async def google_auth_code(body: GoogleCodeRequest):
    return await auth_service.google_auth_code(body.code, body.redirectUri)


async def refresh_access_token(body: RefreshRequest):
    return await auth_service.refresh_access_token(body.refresh_token)


async def get_me(request: Request):
    user = await auth_service.get_me(request.state.user["id"])
    if not user:
        raise NotFoundError("Không tìm thấy người dùng.")
    return {"user": user}
