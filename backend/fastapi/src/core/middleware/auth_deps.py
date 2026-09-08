import asyncpg
import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from core.config.jwt import JWT_ALGORITHM, JWT_SECRET
from core.database.connection import get_db
from features.auth.models.access_token_model import is_access_token_revoked

_bearer = HTTPBearer(auto_error=False)


async def _is_token_blacklisted(payload: dict, db) -> bool:
    """Kiểm tra access token có nằm trong blacklist (đã bị thu hồi khi logout)
    hay không. Token cũ (phát hành trước khi có jti) → bỏ qua check.

    DB lỗi → fail open (log + cho qua) để một sự cố DB không làm sập toàn bộ
    API; lớp bảo vệ chính của session vẫn là refresh token rotation.
    """
    jti = payload.get("jti")
    if not jti:
        return False
    try:
        return await is_access_token_revoked(jti, db)
    except Exception as err:
        print(f"[auth] blacklist check failed: {err}")
        return False


async def require_auth(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: asyncpg.Connection = Depends(get_db),
) -> dict:
    """Bắt buộc đăng nhập. Gán payload (id, role, jti...) vào request.state.user."""
    token = credentials.credentials if credentials else None
    if not token:
        raise HTTPException(status_code=401, detail="Chưa đăng nhập.")

    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.")

    if await _is_token_blacklisted(payload, db):
        raise HTTPException(status_code=401, detail="Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.")

    request.state.user = payload
    return payload


async def optional_auth(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: asyncpg.Connection = Depends(get_db),
) -> dict | None:
    """Gán request.state.user nếu có token hợp lệ, nếu không thì bỏ qua."""
    token = credentials.credentials if credentials else None
    if not token:
        return None
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if not await _is_token_blacklisted(payload, db):
            request.state.user = payload
            return payload
    except Exception:
        pass
    return None
