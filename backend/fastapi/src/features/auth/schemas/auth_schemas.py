from typing import Any, Optional

from pydantic import BaseModel


class LoginRequest(BaseModel):
    identifier: str
    password: str


class RegisterRequest(BaseModel):
    full_name: str
    email: str
    password: str
    role: str = "BUYER"
    username: Optional[str] = None
    phone: Optional[str] = None
    province_code: Optional[str] = None


class GoogleAuthRequest(BaseModel):
    credential: str


class GoogleCodeRequest(BaseModel):
    code: str
    redirectUri: str


class CompleteGoogleSignupRequest(BaseModel):
    pending_token: str
    full_name: str
    phone: str
    role: str = "BUYER"
    username: Optional[str] = None
    province_code: Optional[str] = None


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    refresh_token: Optional[str] = None


class VerifyEmailRequest(BaseModel):
    token: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    email: str
    otp: str
    new_password: str
