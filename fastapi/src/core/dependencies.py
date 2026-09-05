# app/core/dependencies.py
"""
JWT Guard với multi-tenant:
- get_current_user: trả về User
- get_current_shop_id: lấy shop_id từ JWT (UUID)
- get_shop_context: trả về (user, shop_id) — dùng cho hầu hết endpoints
- require_module(name): dependency factory — chặn endpoint nếu module bị tắt
"""
import uuid
from functools import lru_cache
from fastapi import Depends, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from jose import jwt, JWTError

from app.db.session import get_db
from app.core.config import settings
from app.core.exceptions import AppException
from app.core.cache import TTLCache
from app.repositories.user_repo import UserRepository
from app.models.user import User
from app.models.settings import Setting
from app.features.settings.schemas import ModulesValue

# ── Module cache: key = shop_id_str, TTL 60s ─────────────────────────────────
_module_cache = TTLCache(ttl_seconds=60)


async def _get_modules(db: AsyncSession, shop_id: uuid.UUID) -> dict:
    """Đọc modules setting từ DB, cache 60s per shop."""
    key = str(shop_id)
    cached = _module_cache.get(key)
    if cached is not None:
        return cached

    result = await db.execute(
        select(Setting).where(Setting.shop_id == shop_id, Setting.key == "modules")
    )
    row = result.scalars().first()
    modules = ModulesValue(**(row.value if row else {})).model_dump()
    _module_cache.set(key, modules)
    return modules


def invalidate_module_cache(shop_id: uuid.UUID):
    """Gọi sau khi PATCH /settings/modules để cache được làm mới ngay."""
    _module_cache.invalidate(str(shop_id))


def require_module(module_name: str):
    """
    Dependency factory — đặt vào router để chặn toàn bộ module khi bị tắt.

    Ví dụ:
        router = APIRouter(dependencies=[Depends(require_module("shifts"))])

    Khi module bị tắt → 403 MODULE_DISABLED cho mọi request vào router đó.
    Cache 60s — thay đổi settings có hiệu lực trong vòng 1 phút.
    """
    async def _check(
        db:      AsyncSession = Depends(get_db),
        shop_id: uuid.UUID    = Depends(get_current_shop_id),
    ):
        modules = await _get_modules(db, shop_id)
        if not modules.get(module_name, True):
            raise AppException(
                code="MODULE_DISABLED",
                message=f"Chức năng '{module_name}' đã bị tắt bởi quản trị viên",
                status_code=403,
            )
    return _check


async def _check_not_revoked(db: AsyncSession, payload: dict, user: User | None = None) -> None:
    """
    Chặn token đã bị thu hồi:
    - jti nằm trong bảng revoked_tokens (logout 1 phiên cụ thể)
    - tv (token_version) trong payload khác token_version hiện tại của user
      (đổi mật khẩu / POST /auth/revoke → thu hồi TOÀN BỘ phiên)
    """
    jti = payload.get("jti")
    if jti:
        from app.core.security import is_jti_revoked
        if await is_jti_revoked(db, jti):
            raise AppException(code="TOKEN_REVOKED", message="Token đã bị thu hồi. Vui lòng đăng nhập lại.", status_code=401)

    if user is None:
        user_id = payload.get("sub")
        if user_id:
            user = await UserRepository(db).get(int(user_id))
    if user is not None and payload.get("tv", 0) != (user.token_version or 0):
        raise AppException(code="TOKEN_REVOKED", message="Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.", status_code=401)


async def get_current_user(
    authorization: str = Header(..., description="Bearer <token>"),
    db: AsyncSession = Depends(get_db),
) -> User:
    if not authorization.startswith("Bearer "):
        raise AppException(code="INVALID_TOKEN", message="Token không hợp lệ", status_code=401)

    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        user_id: str = payload.get("sub")
        if not user_id:
            raise AppException(code="INVALID_TOKEN", message="Token không hợp lệ", status_code=401)
    except JWTError:
        raise AppException(code="INVALID_TOKEN", message="Token hết hạn hoặc không hợp lệ", status_code=401)

    repo = UserRepository(db)
    user = await repo.get(int(user_id))
    if not user:
        raise AppException(code="USER_NOT_FOUND", message="Tài khoản không tồn tại", status_code=401)
    if not user.is_active:
        raise AppException(code="USER_INACTIVE", message="Tài khoản đã bị khóa", status_code=403)

    await _check_not_revoked(db, payload, user=user)

    return user


async def get_current_shop_id(
    authorization: str = Header(..., description="Bearer <token>"),
    current_user: User = Depends(get_current_user),
) -> uuid.UUID:
    """
    Lấy shop_id từ JWT payload.
    Dùng cho tất cả endpoints cần biết đang thao tác với shop nào.

    Phụ thuộc vào get_current_user (thay vì tự decode token + query users/
    revoked_tokens riêng) để FastAPI cache lại 1 lần/request — tránh chạy lại
    SELECT users + SELECT revoked_tokens y hệt cho mỗi route dùng cả 2 dependency.
    """
    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        shop_id_str = payload.get("shop_id")
        if not shop_id_str:
            raise AppException(
                code="NO_SHOP_CONTEXT",
                message="Token không chứa thông tin shop. Vui lòng đăng nhập lại.",
                status_code=403,
            )
    except JWTError:
        raise AppException(code="INVALID_TOKEN", message="Token hết hạn hoặc không hợp lệ", status_code=401)

    try:
        shop_uuid = uuid.UUID(shop_id_str)
    except ValueError:
        raise AppException(code="INVALID_SHOP_ID", message="shop_id không hợp lệ", status_code=401)

    return shop_uuid


# Convenience tuple dependency
async def get_shop_context(
    current_user: User = Depends(get_current_user),
    shop_id: uuid.UUID = Depends(get_current_shop_id),
) -> tuple[User, uuid.UUID]:
    """
    Trả về (current_user, shop_id).
    Dùng: user, shop_id = Depends(get_shop_context)

    KHÔNG dùng được trực tiếp như vậy — FastAPI không support destructure.
    Dùng riêng từng dependency:
        current_user: User = Depends(get_current_user)
        shop_id: uuid.UUID = Depends(get_current_shop_id)
    """
    return current_user, shop_id