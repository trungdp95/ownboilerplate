"""
Auth configuration for multi-tenant authentication boilerplate.
Allows customization of roles, email settings, OTP settings, and hooks.
"""
from typing import Type, Enum, Callable, Optional, Any
from dataclasses import dataclass


@dataclass
class AuthConfig:
    """
    Configuration for authentication system.
    
    Attributes:
        role_enum_class: Enum class for user roles (e.g., UserRole)
        default_role: Default role for new users
        smtp_host: SMTP server host
        smtp_port: SMTP server port
        smtp_user: SMTP username (from env or config)
        smtp_password: SMTP password (from env or config)
        email_from_name: Name shown in email From field
        email_template_path: Optional path to custom HTML email template
        otp_length: Number of digits in OTP
        otp_expire_minutes: OTP expiration time in minutes
        otp_resend_cooldown_seconds: Cooldown between OTP resend requests
        otp_store_backend: "memory" for in-memory, "redis" for Redis
        access_token_expire_minutes: Access token expiration time
        refresh_token_expire_days: Refresh token expiration time
        on_register_hook: Optional callback called after user registration (user, shop) -> None
        on_pin_set_hook: Optional callback called after PIN is set (user, pin) -> None
        on_password_change_hook: Optional callback called after password change (user) -> None
        enable_multi_tenant: Enable multi-tenant (Shop/ShopMember) support
        enable_pin_code: Enable PIN code feature
        enable_2fa: Enable 2FA (future feature)
    """
    # Role configuration
    role_enum_class: Type[Enum] = None
    default_role: str = "STAFF"
    
    # Email configuration
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 465
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    email_from_name: str = "App"
    email_template_path: Optional[str] = None
    
    # OTP configuration
    otp_length: int = 6
    otp_expire_minutes: int = 10
    otp_resend_cooldown_seconds: int = 60
    otp_store_backend: str = "memory"  # "memory" or "redis"
    
    # JWT configuration
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    
    # Hooks for domain-specific logic
    on_register_hook: Optional[Callable[[Any, Any], None]] = None
    on_pin_set_hook: Optional[Callable[[Any, str], None]] = None
    on_password_change_hook: Optional[Callable[[Any], None]] = None
    
    # Feature flags
    enable_multi_tenant: bool = True
    enable_pin_code: bool = True
    enable_2fa: bool = False
    
    def __post_init__(self):
        """Validate configuration after initialization."""
        if self.otp_store_backend not in ("memory", "redis"):
            raise ValueError("otp_store_backend must be 'memory' or 'redis'")
        
        if self.otp_length < 4 or self.otp_length > 10:
            raise ValueError("otp_length must be between 4 and 10")
        
        if self.otp_expire_minutes < 1 or self.otp_expire_minutes > 60:
            raise ValueError("otp_expire_minutes must be between 1 and 60")


# Global config instance (can be overridden by application)
_config: Optional[AuthConfig] = None


def get_config() -> AuthConfig:
    """Get the global AuthConfig instance."""
    global _config
    if _config is None:
        _config = AuthConfig()
    return _config


def set_config(config: AuthConfig) -> None:
    """Set the global AuthConfig instance."""
    global _config
    _config = config
