# app/core/security.py
"""
JWT với shop_id trong payload để middleware biết tenant nào đang request.
"""
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Union, Optional
from jose import jwt, JWTError
import bcrypt

from app.core.config import settings

ALGORITHM = "HS256"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception:
        return False


def get_password_hash(password: str) -> str:
    salt   = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')


def create_access_token(
    subject: Union[str, Any],
    role: str,
    shop_id: Optional[str] = None,
    token_version: int = 0,
    expires_delta: timedelta = None,
) -> str:
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.access_token_expire_minutes)
    )
    payload = {
        "exp":     expire,
        "sub":     str(subject),
        "role":    role,
        "type":    "access",
        "shop_id": shop_id,
        "tv":      token_version,
        "jti":     str(uuid.uuid4()),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM)


def create_refresh_token(
    subject: Union[str, Any],
    role: str,
    shop_id: Optional[str] = None,
    token_version: int = 0,
    expires_delta: timedelta = None,
) -> str:
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(days=settings.refresh_token_expire_days)
    )
    payload = {
        "exp":     expire,
        "sub":     str(subject),
        "role":    role,
        "type":    "refresh",
        "shop_id": shop_id,
        "tv":      token_version,
        "jti":     str(uuid.uuid4()),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    return jwt.decode(token, settings.secret_key, algorithms=[ALGORITHM])


async def revoke_jti(db, jti: str, expires_at: datetime) -> None:
    """Đưa 1 jti (access hoặc refresh token) vào blacklist tới khi nó tự hết hạn."""
    from app.models.token import RevokedToken
    db.add(RevokedToken(jti=uuid.UUID(jti), expires_at=expires_at))
    await db.commit()


async def is_jti_revoked(db, jti: str) -> bool:
    from sqlalchemy import select
    from app.models.token import RevokedToken
    result = await db.execute(select(RevokedToken).where(RevokedToken.jti == uuid.UUID(jti)))
    return result.scalars().first() is not None