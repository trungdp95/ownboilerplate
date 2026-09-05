# Auth Boilerplate

Multi-tenant authentication boilerplate for FastAPI with customizable roles, email settings, and hooks.

## Features

- **Multi-tenant support**: Shop/ShopMember models for SaaS applications
- **Customizable roles**: Configure role enum via AuthConfig
- **OTP password reset**: Email-based OTP with configurable SMTP
- **PIN code**: Optional PIN for approving sensitive actions
- **JWT tokens**: Access + refresh tokens with revocation support
- **Hooks**: Domain-specific logic hooks (register, PIN set, password change)
- **Generic email service**: Configurable SMTP with custom HTML templates

## Installation

```python
from features.auth.config import AuthConfig, set_config
from features.auth.routes import auth_router
from myapp.models.user import CustomUserRole

# Configure auth
config = AuthConfig(
    role_enum_class=CustomUserRole,
    default_role="USER",
    smtp_user=os.getenv("SMTP_USER"),
    smtp_password=os.getenv("SMTP_PASSWORD"),
    enable_multi_tenant=True,
    enable_pin_code=False,
    on_register_hook=my_register_hook,
)
set_config(config)

# Include router
app.include_router(auth_router, prefix="/auth", tags=["Auth"])
```

## Configuration

### AuthConfig

```python
@dataclass
class AuthConfig:
    # Role configuration
    role_enum_class: Type[Enum] = None
    default_role: str = "STAFF"
    
    # Email configuration
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 465
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    email_from_name: str = "App"
    email_template_path: Optional[str] = None  # Custom HTML template
    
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
```

## Hooks

### Register Hook

Called after user registration (useful for trial activation, welcome emails, etc.):

```python
async def my_register_hook(user, shop):
    # Activate trial plan
    await plan_service.activate_trial(shop, user.email)
    
    # Send welcome email
    await email_service.send_welcome(user.email, user.full_name)

config = AuthConfig(on_register_hook=my_register_hook)
```

### PIN Set Hook

Called after PIN code is set:

```python
async def my_pin_set_hook(user, pin):
    # Log PIN set event
    await audit_service.log_event(user.id, "PIN_SET")

config = AuthConfig(on_pin_set_hook=my_pin_set_hook)
```

### Password Change Hook

Called after password is changed:

```python
async def my_password_change_hook(user):
    # Revoke all sessions
    user.token_version += 1
    # Send security notification
    await email_service.send_security_alert(user.email)

config = AuthConfig(on_password_change_hook=my_password_change_hook)
```

## Custom Email Template

Create a custom HTML template file:

```html
<!-- otp_template.html -->
<div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px;">
  <h2>Verification Code</h2>
  <p>Hello {{name}},</p>
  <p>Your code is:</p>
  <div style="font-size:36px;font-weight:bold;">{{otp}}</div>
</div>
```

Configure in AuthConfig:

```python
config = AuthConfig(email_template_path="path/to/otp_template.html")
```

## API Endpoints

- `POST /auth/register` - Register new user (with optional shop)
- `POST /auth/login` - Login with email/password
- `POST /auth/refresh` - Refresh access token
- `POST /auth/forgot-password` - Request OTP for password reset
- `POST /auth/resend-otp` - Resend OTP
- `POST /auth/verify-otp` - Verify OTP
- `POST /auth/reset-password` - Reset password with OTP
- `GET /auth/me` - Get current user profile
- `PATCH /auth/me` - Update profile
- `PATCH /auth/me/password` - Change password
- `PATCH /auth/me/pin` - Set PIN code
- `POST /auth/logout` - Logout (revoke current session)
- `POST /auth/revoke` - Revoke all sessions

## Models

### User

```python
class User(Base):
    id: int
    email: str
    hashed_password: str
    full_name: str | None
    role: str  # Customizable via config
    is_active: bool
    phone: str | None
    default_shop_id: UUID | None
    token_version: int
    pin_code_hash: str | None
```

### Shop (multi-tenant)

```python
class Shop(Base):
    id: UUID
    owner_id: int
    name: str
    slug: str
```

### ShopMember

```python
class ShopMember(Base):
    shop_id: UUID
    user_id: int
    role: str
    is_active: bool
```

## Dependencies

- FastAPI
- SQLAlchemy
- Pydantic
- python-jose (JWT)
- bcrypt
- slowapi (rate limiting)

## Testing

```python
import pytest
from features.auth.config import set_config, AuthConfig

@pytest.fixture
def auth_config():
    config = AuthConfig(
        enable_multi_tenant=False,
        enable_pin_code=False,
    )
    set_config(config)
    yield config
```

## Migration from Current Project

1. Copy files from `backend/app/features/auth/` to boilerplate
2. Update imports to use `features.auth.*` instead of `app.features.auth.*`
3. Configure AuthConfig in your app initialization
4. Remove hardcoded role enum references
5. Add hooks for domain-specific logic (Plan activation, etc.)
