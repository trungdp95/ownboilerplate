# app/models/shop.py
"""
Bảng shops — mỗi user ADMIN đăng ký = 1 shop = 1 tenant.
Tất cả dữ liệu kinh doanh đều gắn shop_id.
"""
import enum
import uuid
from datetime import datetime
from sqlalchemy import String, Text, Boolean, ForeignKey, DateTime, func, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin, SoftDeleteMixin


class ShopPlan(str, enum.Enum):
    FREE     = "free"
    PRO      = "pro"
    ULTIMATE = "ultimate"


class ShopType(str, enum.Enum):
    RETAIL = "retail"
    FNB    = "fnb"


class Shop(UUIDMixin, Base, TimestampMixin, SoftDeleteMixin):
    """
    shops — đại diện cho 1 tenant (cửa hàng).
    owner_id → users.id (ADMIN đầu tiên của shop).
    """
    __tablename__ = "shops"

    owner_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str | None] = mapped_column(String(100), unique=True, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    tax_code: Mapped[str | None] = mapped_column(String(50), nullable=True)
    website: Mapped[str | None] = mapped_column(String(255), nullable=True)
    logo_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    currency: Mapped[str] = mapped_column(String(10), default="VND", nullable=False)
    timezone: Mapped[str] = mapped_column(String(50), default="Asia/Ho_Chi_Minh", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    plan: Mapped[str] = mapped_column(
        SAEnum(ShopPlan, name="shop_plan_enum", values_callable=lambda x: [e.value for e in x]),
        default=ShopPlan.FREE.value,
        nullable=False,
        server_default=ShopPlan.FREE.value,
    )
    plan_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    trial_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    trial_ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    shop_status: Mapped[str] = mapped_column(
        SAEnum(
            "trial", "active", "expired", "suspended",
            name="shop_status_enum", create_type=False,
        ),
        nullable=False,
        server_default="trial",
    )
    shop_type: Mapped[str] = mapped_column(
        SAEnum(ShopType, name="shop_type_enum", values_callable=lambda x: [e.value for e in x]),
        default=ShopType.RETAIL.value,
        nullable=False,
        server_default=ShopType.RETAIL.value,
    )

    owner: Mapped["User"] = relationship(foreign_keys=[owner_id])  # type: ignore
    members: Mapped[list["ShopMember"]] = relationship(back_populates="shop")


class ShopMember(UUIDMixin, Base, TimestampMixin, SoftDeleteMixin):
    """
    shop_members — liên kết user ↔ shop + role trong shop đó.
    1 user có thể là nhân viên của nhiều shop.
    """
    __tablename__ = "shop_members"

    shop_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("shops.id"), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"), nullable=False, index=True
    )
    role: Mapped[str] = mapped_column(String(50), nullable=False)  # ADMIN|MANAGER|STAFF|CASHIER
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    shop: Mapped["Shop"] = relationship(back_populates="members")
    user: Mapped["User"] = relationship()  # type: ignore