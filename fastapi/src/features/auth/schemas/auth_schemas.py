import re
import uuid
from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator
from typing import Optional, Any
from datetime import date
from features.auth.config import get_config

_SCRIPT_RE = re.compile(r"<[^>]*>|javascript\s*:|on\w+\s*=", re.IGNORECASE)
_SPECIAL_CHAR_RE = re.compile(r"[!@#$%^&*()_+=\[\]{};':\"\\|,.<>/?`~]")
_EMAIL_DOMAIN_RE = re.compile(r"^[^@]+@([^@]+)$")


def _sanitize(value: Optional[str]) -> Optional[str]:
    if value is None:
        return value
    if _SCRIPT_RE.search(value):
        raise ValueError("Giá trị chứa nội dung không hợp lệ")
    return value


def _normalize_phone(value: Optional[str]) -> Optional[str]:
    if value is None:
        return value
    v = value.strip().replace(" ", "").replace("-", "")
    if v.startswith("+84"):
        v = "0" + v[3:]
    elif v.startswith("84") and len(v) == 11:
        v = "0" + v[2:]
    if not re.fullmatch(r"0\d{9}", v):
        raise ValueError("Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0 (hoặc +84)")
    return v


def _validate_dob(v: Optional[date]) -> Optional[date]:
    if v is None:
        return v
    today = date.today()
    if v > today:
        raise ValueError("Ngày sinh không được là ngày trong tương lai")
    age = today.year - v.year - ((today.month, today.day) < (v.month, v.day))
    if age > 100:
        raise ValueError("Tuổi không hợp lệ (tối đa 100 tuổi)")
    return v


def _validate_full_name(v: Optional[str]) -> Optional[str]:
    if v is None:
        return v
    _sanitize(v)
    if not v.strip():
        raise ValueError("Họ tên không được chỉ chứa khoảng trắng")
    if len(v.strip()) < 2:
        raise ValueError("Họ tên phải có ít nhất 2 ký tự")
    if _SPECIAL_CHAR_RE.search(v):
        raise ValueError("Họ tên không được chứa ký tự đặc biệt")
    return v.strip()


def _validate_email_domain(v: str) -> str:
    if not v.isascii():
        raise ValueError("Email không được chứa ký tự tiếng Việt hoặc ký tự đặc biệt")
    m = _EMAIL_DOMAIN_RE.match(v)
    if m:
        domain = m.group(1)
        if len(domain) > 253:
            raise ValueError("Tên miền email quá dài")
        parts = domain.split(".")
        if any(len(p) > 63 or len(p) == 0 for p in parts):
            raise ValueError("Tên miền email không hợp lệ")
        if len(parts) < 2 or len(parts[-1]) < 2:
            raise ValueError("Tên miền email không hợp lệ")
    return v


class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = Field(None, max_length=100)
    role: str = Field(default_factory=lambda: get_config().default_role)
    is_active: bool = True

    @field_validator("email", mode="after")
    @classmethod
    def validate_email(cls, v: str) -> str:
        return _validate_email_domain(v)

    @field_validator("full_name", mode="after")
    @classmethod
    def validate_full_name(cls, v: Optional[str]) -> Optional[str]:
        return _validate_full_name(v)


class UserCreate(UserBase):
    password:      str           = Field(..., min_length=6, max_length=50)
    shop_name:     Optional[str] = Field(None, max_length=255)
    phone:         Optional[str] = Field(None, max_length=20)
    gender:        Optional[str] = Field(None, pattern="^(male|female|other)$")
    date_of_birth: Optional[date] = None
    address:       Optional[str] = None
    tax_code:      Optional[str] = Field(None, max_length=50)
    website:       Optional[str] = Field(None, max_length=255)

    @field_validator("password", mode="after")
    @classmethod
    def password_not_contain_email(cls, v: str, info) -> str:
        email = (info.data or {}).get("email", "")
        if email and email.split("@")[0].lower() in v.lower():
            raise ValueError("Mật khẩu không được chứa tên đăng nhập email")
        return v

    @field_validator("phone", mode="before")
    @classmethod
    def phone_format(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_phone(v)

    @field_validator("date_of_birth", mode="after")
    @classmethod
    def dob_validate(cls, v: Optional[date]) -> Optional[date]:
        return _validate_dob(v)

    @field_validator("address", "shop_name", "tax_code", "website", mode="after")
    @classmethod
    def sanitize_strings(cls, v: Optional[str]) -> Optional[str]:
        return _sanitize(v)


class UserLogin(BaseModel):
    email:    EmailStr
    password: str = Field(..., min_length=6)


class UserUpdate(BaseModel):
    full_name:    Optional[str]  = Field(None, max_length=100)
    phone:        Optional[str]  = Field(None, max_length=20)
    gender:       Optional[str]  = Field(None, pattern="^(male|female|other)$")
    date_of_birth: Optional[date] = None
    address:      Optional[str]  = None
    tax_code:     Optional[str]  = Field(None, max_length=50)
    website:      Optional[str]  = Field(None, max_length=255)
    avatar_url:   Optional[str]  = None

    @field_validator("full_name", mode="after")
    @classmethod
    def validate_full_name(cls, v: Optional[str]) -> Optional[str]:
        return _validate_full_name(v)

    @field_validator("phone", mode="before")
    @classmethod
    def phone_format(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_phone(v)

    @field_validator("date_of_birth", mode="after")
    @classmethod
    def dob_validate(cls, v: Optional[date]) -> Optional[date]:
        return _validate_dob(v)

    @field_validator("address", "tax_code", "website", "avatar_url", mode="after")
    @classmethod
    def sanitize_strings(cls, v: Optional[str]) -> Optional[str]:
        return _sanitize(v)


class UserResponse(BaseModel):
    id:           int
    email:        EmailStr
    full_name:    Optional[str]
    role:         str
    is_active:    bool
    phone:        Optional[str]    = None
    gender:       Optional[str]    = None
    date_of_birth: Optional[date]  = None
    address:      Optional[str]    = None
    tax_code:     Optional[str]    = None
    website:      Optional[str]    = None
    avatar_url:   Optional[str]    = None
    default_shop_id: Optional[uuid.UUID] = None
    login_count:  int              = 0

    model_config = ConfigDict(from_attributes=True)


class ShopResponse(BaseModel):
    id:       uuid.UUID
    name:     str
    slug:     Optional[str]
    phone:    Optional[str]
    email:    Optional[str]
    address:  Optional[str]
    tax_code: Optional[str]
    website:  Optional[str]
    logo_url: Optional[str]
    currency: str
    timezone: str

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token:  str
    refresh_token: str
    token_type:    str = "bearer"


class TokenPayload(BaseModel):
    sub:     Optional[str] = None
    role:    Optional[str] = None
    shop_id: Optional[str] = None
    type:    Optional[str] = None


class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str = Field(..., min_length=6)


class ChangePinRequest(BaseModel):
    """Đặt/đổi mã PIN 4-6 số dùng để duyệt Huỷ món/Huỷ bàn tại quầy — chỉ
    role MANAGER/ADMIN mới set được (xem AuthService.set_pin)."""
    current_password: str
    new_pin: str = Field(..., pattern=r"^\d{4,6}$")


class RefreshRequest(BaseModel):
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr
    phone: str


class ResendOtpRequest(BaseModel):
    email: EmailStr


class VerifyOtpRequest(BaseModel):
    email: EmailStr
    otp:   str


class ResetPasswordRequest(BaseModel):
    email:       EmailStr
    reset_token: str
    new_password: str


class LogoutRequest(BaseModel):
    refresh_token: str | None = None
