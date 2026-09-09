from typing import Any, Optional

from pydantic import BaseModel


class UpdateProfileRequest(BaseModel):
    # Tất cả optional — chỉ field nào có mặt mới được cập nhật.
    model_config = {"extra": "ignore"}

    full_name: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    phone: Optional[Any] = None
    extra: Optional[dict] = None


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


class ChangeEmailRequest(BaseModel):
    password: str
    email: str


class PasswordOnlyRequest(BaseModel):
    password: str
