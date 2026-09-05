"""
Auth service với multi-tenant:
- register() tạo User ADMIN + Shop + ShopMember trong 1 transaction
- authenticate() trả về (token, refresh_token, user)
- refresh() giữ nguyên
"""
import uuid
import re
from datetime import datetime, timezone
from typing import Optional, Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from jose import JWTError

from features.auth.config import get_config, AuthConfig
from features.auth.schemas import (
    UserCreate, UserLogin, UserUpdate,
    ForgotPasswordRequest, ResendOtpRequest,
    VerifyOtpRequest, ResetPasswordRequest,
    ChangePasswordRequest, LogoutRequest,
)
from features.auth.helpers.otp import issue_otp, get_otp_entry, delete_otp_entry
from features.auth.models.user_model import User
from features.auth.models.shop_model import Shop, ShopMember
from core.security import (
    get_password_hash, verify_password,
    create_access_token, create_refresh_token, decode_token,
)
from core.exceptions import AppException


def _slugify(text: str) -> str:
    import unicodedata
    text = unicodedata.normalize('NFKD', text)
    text = text.encode('ascii', 'ignore').decode('ascii')
    text = re.sub(r'[^\w\s-]', '', text.lower())
    text = re.sub(r'[-\s]+', '-', text).strip('-')
    return text[:80]


class AuthService:
    def __init__(self, user_repo: Any, config: Optional[AuthConfig] = None):
        self.user_repo = user_repo
        self.config = config or get_config()

    async def register(self, user_in: UserCreate) -> tuple:
        existing = await self.user_repo.get_by(field="email", value=user_in.email)
        if existing:
            raise AppException(code="EMAIL_EXISTS", message="Email này đã được sử dụng", status_code=400)

        if getattr(user_in, 'phone', None):
            phone_check = await self.user_repo.db.execute(
                select(User).where(
                    User.phone == user_in.phone,
                    User.deleted_at.is_(None),
                )
            )
            if phone_check.scalars().first():
                raise AppException(code="PHONE_EXISTS", message="Số điện thoại này đã được đăng ký", status_code=400)

        db = self.user_repo.db

        from core.sanitize import sanitize_text
        db_user = User(
            email=user_in.email,
            hashed_password=get_password_hash(user_in.password),
            full_name=sanitize_text(user_in.full_name),
            role=self.config.default_role,
            is_active=True,
            phone=getattr(user_in, 'phone', None),
            date_of_birth=getattr(user_in, 'date_of_birth', None),
            address=getattr(user_in, 'address', None),
            tax_code=getattr(user_in, 'tax_code', None),
            website=getattr(user_in, 'website', None),
            gender=getattr(user_in, 'gender', None),
        )
        db.add(db_user)
        await db.flush()

        shop = None
        if self.config.enable_multi_tenant:
            shop_name = sanitize_text(getattr(user_in, 'shop_name', None) or (user_in.full_name or user_in.email.split('@')[0]))
            slug_base = _slugify(shop_name)
            slug = f"{slug_base}-{str(db_user.id)}"

            shop = Shop(owner_id=db_user.id, name=shop_name, slug=slug)
            db.add(shop)
            await db.flush()

            db_user.default_shop_id = shop.id

            member = ShopMember(shop_id=shop.id, user_id=db_user.id, role=self.config.default_role, is_active=True)
            db.add(member)

        await db.commit()
        await db.refresh(db_user)
        if shop:
            await db.refresh(shop)

        # Hook cho domain-specific logic (e.g., Plan activation)
        if self.config.on_register_hook:
            await self.config.on_register_hook(db_user, shop)

        return db_user, shop

    async def authenticate(self, login_data: UserLogin) -> tuple:
        user = await self.user_repo.get_by(field="email", value=login_data.email)
        if not user:
            raise AppException(code="INVALID_CREDENTIALS", message="Email hoặc mật khẩu không chính xác", status_code=401)
        if not user.is_active:
            raise AppException(code="USER_INACTIVE", message="Tài khoản đã bị khóa", status_code=403)
        if not verify_password(login_data.password, user.hashed_password):
            raise AppException(code="INVALID_CREDENTIALS", message="Email hoặc mật khẩu không chính xác", status_code=401)

        user.login_count = (user.login_count or 0) + 1
        await self.user_repo.db.commit()
        await self.user_repo.db.refresh(user)

        role          = user.role if isinstance(user.role, str) else user.role.value
        shop_id       = str(user.default_shop_id) if user.default_shop_id else None
        tv            = user.token_version or 0
        access_token  = create_access_token(subject=str(user.id), role=role, shop_id=shop_id, token_version=tv)
        refresh_token = create_refresh_token(subject=str(user.id), role=role, shop_id=shop_id, token_version=tv)

        return access_token, refresh_token, user

    async def refresh(self, refresh_token: str) -> str:
        try:
            payload = decode_token(refresh_token)
        except JWTError:
            raise AppException(code="INVALID_REFRESH_TOKEN", message="Refresh token không hợp lệ hoặc đã hết hạn", status_code=401)

        if payload.get("type") != "refresh":
            raise AppException(code="INVALID_TOKEN_TYPE", message="Token không phải refresh token", status_code=401)

        user_id = payload.get("sub")
        user    = await self.user_repo.get_by(field="id", value=int(user_id))
        if not user or not user.is_active:
            raise AppException(code="USER_NOT_FOUND", message="Tài khoản không tồn tại", status_code=401)

        from app.core.security import is_jti_revoked
        jti = payload.get("jti")
        if jti and await is_jti_revoked(self.user_repo.db, jti):
            raise AppException(code="TOKEN_REVOKED", message="Refresh token đã bị thu hồi. Vui lòng đăng nhập lại.", status_code=401)
        if payload.get("tv", 0) != (user.token_version or 0):
            raise AppException(code="TOKEN_REVOKED", message="Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.", status_code=401)

        role     = user.role if isinstance(user.role, str) else user.role.value
        shop_id  = str(user.default_shop_id) if user.default_shop_id else None
        return create_access_token(subject=str(user.id), role=role, shop_id=shop_id, token_version=user.token_version or 0)

    async def revoke_all_sessions(self, user: User) -> None:
        user.token_version = (user.token_version or 0) + 1
        await self.user_repo.db.commit()

    # ── Forgot Password Flow ────────────────────────────────────────────────

    async def forgot_password(self, data: ForgotPasswordRequest, db: AsyncSession):
        from app.models.user import User
        result = await db.execute(
            select(User).where(
                User.email == data.email,
                User.deleted_at.is_(None),
                User.is_active == True,
            )
        )
        user = result.scalars().first()

        if not user:
            raise AppException(code="USER_NOT_FOUND", message="Email này chưa được đăng ký trong hệ thống", status_code=404)

        if user.phone and user.phone != data.phone:
            raise AppException(code="PHONE_NOT_MATCH", message="Số điện thoại không khớp với tài khoản", status_code=400)

        await issue_otp(user, data.email)

    async def resend_otp(self, data: ResendOtpRequest, db: AsyncSession):
        entry = get_otp_entry(data.email)
        if not entry:
            raise AppException(
                code="OTP_NOT_FOUND",
                message="Chưa có yêu cầu đặt lại mật khẩu nào cho email này. Vui lòng dùng chức năng Quên mật khẩu trước.",
                status_code=404,
            )

        user = await db.get(User, entry["user_id"])
        if not user:
            raise AppException(code="USER_NOT_FOUND", message="Tài khoản không tồn tại", status_code=404)

        await issue_otp(user, data.email)

    async def verify_otp(self, data: VerifyOtpRequest) -> str:
        import random, string
        entry = get_otp_entry(data.email)
        if not entry:
            raise AppException(code="OTP_NOT_FOUND", message="OTP không tồn tại hoặc đã hết hạn", status_code=400)

        if datetime.now(timezone.utc) > entry["expires_at"]:
            delete_otp_entry(data.email)
            raise AppException(code="OTP_EXPIRED", message="OTP đã hết hạn, vui lòng yêu cầu lại", status_code=400)

        if entry["otp"] != data.otp:
            raise AppException(code="OTP_INVALID", message="Mã OTP không đúng", status_code=400)

        reset_token = ''.join(random.choices(string.ascii_letters + string.digits, k=32))
        entry["reset_token"] = reset_token
        entry["verified"]    = True

        return reset_token

    async def reset_password(self, data: ResetPasswordRequest, db: AsyncSession):
        entry = get_otp_entry(data.email)
        if not entry or not entry.get("verified"):
            raise AppException(code="RESET_NOT_VERIFIED", message="Vui lòng xác nhận OTP trước", status_code=400)

        if entry.get("reset_token") != data.reset_token:
            raise AppException(code="INVALID_RESET_TOKEN", message="Reset token không hợp lệ", status_code=400)

        if datetime.now(timezone.utc) > entry["expires_at"]:
            delete_otp_entry(data.email)
            raise AppException(code="TOKEN_EXPIRED", message="Phiên đặt lại mật khẩu đã hết hạn", status_code=400)

        from app.core.security import get_password_hash
        user = await db.get(User, entry["user_id"])
        if not user:
            raise AppException(code="USER_NOT_FOUND", message="Tài khoản không tồn tại", status_code=404)

        user.hashed_password = get_password_hash(data.new_password)
        await db.commit()

        delete_otp_entry(data.email)

    # ── Profile ─────────────────────────────────────────────────────────────

    async def update_profile(self, data: UserUpdate, current_user: User, db: AsyncSession):
        for k, v in data.model_dump(exclude_none=True).items():
            if hasattr(current_user, k):
                setattr(current_user, k, v)
        await db.commit()
        await db.refresh(current_user)

    async def change_password(self, body: ChangePasswordRequest, current_user: User, db: AsyncSession):
        from core.security import verify_password, get_password_hash as _hash
        if not verify_password(body.old_password, current_user.hashed_password):
            raise AppException(code="WRONG_PASSWORD", message="Mật khẩu cũ không đúng", status_code=400)
        if len(body.new_password) < 6:
            raise AppException(code="INVALID_PASSWORD", message="Mật khẩu mới tối thiểu 6 ký tự", status_code=400)
        current_user.hashed_password = _hash(body.new_password)
        current_user.token_version = (current_user.token_version or 0) + 1
        await db.commit()
        
        # Hook cho domain-specific logic
        if self.config.on_password_change_hook:
            await self.config.on_password_change_hook(current_user)

    async def set_pin(self, body, current_user: User, db: AsyncSession):
        if not self.config.enable_pin_code:
            raise AppException(
                code="FEATURE_DISABLED",
                message="Tính năng PIN code đã bị tắt",
                status_code=403,
            )
        
        from core.security import verify_password, get_password_hash as _hash
        
        # Generic role check - can be overridden via config
        if self.config.role_enum_class:
            from features.auth.models.user_model import UserRole
            if current_user.role not in (UserRole.MANAGER.value, UserRole.ADMIN.value):
                raise AppException(
                    code="FORBIDDEN",
                    message="Chỉ Quản lý/Admin mới được đặt mã PIN duyệt",
                    status_code=403,
                )
        
        if not verify_password(body.current_password, current_user.hashed_password):
            raise AppException(code="WRONG_PASSWORD", message="Mật khẩu hiện tại không đúng", status_code=400)
        current_user.pin_code_hash = _hash(body.new_pin)
        await db.commit()
        
        # Hook cho domain-specific logic
        if self.config.on_pin_set_hook:
            await self.config.on_pin_set_hook(current_user, body.new_pin)

    # ── Logout ──────────────────────────────────────────────────────────────

    async def logout(self, authorization: str, body: LogoutRequest, db: AsyncSession):
        from core.security import revoke_jti, decode_token as _decode, JWTError as _JWTError
        access_token = authorization.split(" ")[1]
        payload = _decode(access_token)
        await revoke_jti(db, payload["jti"], datetime.fromtimestamp(payload["exp"], tz=timezone.utc))

        if body.refresh_token:
            try:
                rpayload = _decode(body.refresh_token)
                await revoke_jti(db, rpayload["jti"], datetime.fromtimestamp(rpayload["exp"], tz=timezone.utc))
            except JWTError:
                pass
