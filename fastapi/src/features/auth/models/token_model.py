# app/models/token.py
"""
Blacklist cho từng token riêng lẻ (dùng khi logout 1 phiên).
Thu hồi TOÀN BỘ phiên của user (đổi mật khẩu / nghi lộ tài khoản) dùng
users.token_version thay vì bảng này (xem app/models/user.py).
"""
import uuid
from datetime import datetime
from sqlalchemy import DateTime, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class RevokedToken(Base):
    __tablename__ = "revoked_tokens"

    jti: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
