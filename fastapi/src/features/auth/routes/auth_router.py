from fastapi import APIRouter, Depends, Header, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.repositories.user_repo import UserRepository
from app.features.auth.service import AuthService
from app.features.auth.schemas import (
    UserCreate, UserLogin, UserResponse, ShopResponse, UserUpdate,
    ChangePasswordRequest, ChangePinRequest, RefreshRequest, ForgotPasswordRequest,
    ResendOtpRequest, VerifyOtpRequest, ResetPasswordRequest, LogoutRequest,
)
from app.core.permissions import require_any
from app.core.rate_limit import limiter
from app.models.user import User

router = APIRouter(prefix="/auth", tags=["Authentication"])


def get_auth_service(db: AsyncSession = Depends(get_db)) -> AuthService:
    return AuthService(user_repo=UserRepository(db))


@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/hour")
async def register(
    request: Request,
    user_in: UserCreate,
    auth_service: AuthService = Depends(get_auth_service),
):
    user, shop = await auth_service.register(user_in)
    return {
        "data": {
            "user": UserResponse.model_validate(user).model_dump(),
            "shop": ShopResponse.model_validate(shop).model_dump(),
        },
        "message": "Đăng ký thành công",
    }


@router.post("/login", response_model=dict)
@limiter.limit("10/minute")
async def login(
    request: Request,
    login_data: UserLogin,
    auth_service: AuthService = Depends(get_auth_service),
):
    access_token, refresh_token, user = await auth_service.authenticate(login_data)
    return {
        "data": {
            "access_token":  access_token,
            "refresh_token": refresh_token,
            "token_type":    "bearer",
            "user": UserResponse.model_validate(user).model_dump(mode='json'),
        },
        "message": "ok",
    }


@router.post("/refresh", response_model=dict)
async def refresh(
    body: RefreshRequest,
    auth_service: AuthService = Depends(get_auth_service),
):
    new_token = await auth_service.refresh(body.refresh_token)
    return {"data": {"access_token": new_token, "token_type": "bearer"}, "message": "ok"}


@router.post("/forgot-password", response_model=dict)
@limiter.limit("5/hour")
async def forgot_password(
    request: Request,
    data: ForgotPasswordRequest,
    db:   AsyncSession = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
):
    await auth_service.forgot_password(data, db)
    return {"data": None, "message": "OTP đã được gửi vào email của bạn"}


@router.post("/resend-otp", response_model=dict)
@limiter.limit("5/hour")
async def resend_otp(
    request: Request,
    data: ResendOtpRequest,
    db:   AsyncSession = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
):
    await auth_service.resend_otp(data, db)
    return {"data": None, "message": "OTP mới đã được gửi vào email của bạn"}


@router.post("/verify-otp", response_model=dict)
@limiter.limit("20/hour")
async def verify_otp(
    request: Request,
    data: VerifyOtpRequest,
    auth_service: AuthService = Depends(get_auth_service),
):
    reset_token = await auth_service.verify_otp(data)
    return {"data": {"reset_token": reset_token}, "message": "OTP hợp lệ"}


@router.post("/reset-password", response_model=dict)
@limiter.limit("10/hour")
async def reset_password(
    request: Request,
    data: ResetPasswordRequest,
    db:   AsyncSession = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
):
    await auth_service.reset_password(data, db)
    return {"data": None, "message": "Đặt mật khẩu mới thành công"}


@router.get("/me", response_model=dict, summary="Thông tin cá nhân")
async def get_me(
    db:           AsyncSession = Depends(get_db),
    current_user: User         = Depends(require_any),
):
    return {"data": UserResponse.model_validate(current_user).model_dump(mode='json'), "message": "ok"}


@router.patch("/me", response_model=dict, summary="Cập nhật thông tin cá nhân")
async def update_me(
    data:         UserUpdate,
    db:           AsyncSession = Depends(get_db),
    current_user: User         = Depends(require_any),
    auth_service: AuthService  = Depends(get_auth_service),
):
    await auth_service.update_profile(data, current_user, db)
    return {"data": UserResponse.model_validate(current_user).model_dump(mode='json'), "message": "ok"}


@router.patch("/me/password", response_model=dict, summary="Đổi mật khẩu")
async def change_password(
    body:         ChangePasswordRequest,
    db:           AsyncSession = Depends(get_db),
    current_user: User         = Depends(require_any),
    auth_service: AuthService  = Depends(get_auth_service),
):
    await auth_service.change_password(body, current_user, db)
    return {"data": None, "message": "Đổi mật khẩu thành công. Vui lòng đăng nhập lại."}


@router.patch("/me/pin", response_model=dict, summary="Đặt/đổi mã PIN duyệt (Huỷ món/Huỷ bàn)")
async def set_pin(
    body:         ChangePinRequest,
    db:           AsyncSession = Depends(get_db),
    current_user: User         = Depends(require_any),
    auth_service: AuthService  = Depends(get_auth_service),
):
    await auth_service.set_pin(body, current_user, db)
    return {"data": None, "message": "Đặt mã PIN thành công"}


@router.post("/logout", response_model=dict, summary="Đăng xuất — thu hồi ngay access token hiện tại (và refresh token nếu gửi kèm)")
async def logout(
    body:          LogoutRequest = LogoutRequest(),
    authorization: str           = Header(...),
    db:            AsyncSession  = Depends(get_db),
    current_user:  User          = Depends(require_any),
    auth_service:  AuthService   = Depends(get_auth_service),
):
    await auth_service.logout(authorization, body, db)
    return {"data": None, "message": "Đăng xuất thành công"}


@router.post("/revoke", response_model=dict, summary="Thu hồi toàn bộ phiên đăng nhập trên mọi thiết bị")
async def revoke_all_sessions(
    db:           AsyncSession    = Depends(get_db),
    current_user: User            = Depends(require_any),
    auth_service: AuthService     = Depends(get_auth_service),
):
    await auth_service.revoke_all_sessions(current_user)
    return {"data": None, "message": "Đã thu hồi toàn bộ phiên đăng nhập. Vui lòng đăng nhập lại."}
