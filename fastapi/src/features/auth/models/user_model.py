# app/models/user.py
import enum
import uuid
from datetime import datetime, date
from sqlalchemy import String, Boolean, Integer, DateTime, Date, Text, func, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, SoftDeleteMixin


class UserRole(str, enum.Enum):
    ADMIN   = "ADMIN"
    MANAGER = "MANAGER"
    STAFF   = "STAFF"
    CASHIER = "CASHIER"


class GenderEnum(str, enum.Enum):
    MALE   = "male"
    FEMALE = "female"
    OTHER  = "other"


class User(Base, SoftDeleteMixin):
    """
    users — integer PK, có deleted_at.
    Mỗi user ADMIN khi đăng ký sẽ được tạo 1 Shop tự động.
    shop_id = shop mặc định user thuộc về (để backward compat).
    """
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # ── Auth ────────────────────────────────────────────────────────────────
    email: Mapped[str] = mapped_column(
        String(255), unique=True, index=True, nullable=False
    )
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    # PIN 4-6 số (bcrypt, tái dùng get_password_hash/verify_password) — chỉ
    # user role MANAGER/ADMIN mới set được, dùng để duyệt nhanh tại quầy
    # (Huỷ món/Huỷ bàn) mà không cần đăng xuất tài khoản nhân viên đang thao
    # tác. Xem app/features/tables/pin.py.
    pin_code_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # ── Profile ──────────────────────────────────────────────────────────────
    full_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    gender: Mapped[str | None] = mapped_column(String(10), nullable=True)   # male|female|other
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    tax_code: Mapped[str | None] = mapped_column(String(50), nullable=True)
    website: Mapped[str | None] = mapped_column(String(255), nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)

    # ── Access ───────────────────────────────────────────────────────────────
    role: Mapped[str] = mapped_column(
        String(50), default=UserRole.STAFF, nullable=False
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_superadmin: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # ── Multi-tenant: shop mặc định ──────────────────────────────────────────
    # Được set sau khi Shop tạo xong trong auth_service.register()
    default_shop_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("shops.id", use_alter=True, name="fk_user_default_shop"),
        nullable=True,
    )

    # Đếm số lần đăng nhập — dùng để trigger onboarding lần đầu
    login_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Tăng lên mỗi khi cần thu hồi TOÀN BỘ token đã phát hành (đổi mật khẩu,
    # nghi lộ tài khoản, POST /auth/revoke). Token cũ có "tv" khác giá trị
    # hiện tại của user sẽ bị từ chối ngay cả khi JWT chưa hết hạn.
    token_version: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<User(email={self.email}, role={self.role})>"