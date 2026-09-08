# Auth + Payment Boilerplate (FastAPI)

FastAPI variant of `boilerplate/backend` (Express). Follows the same
SRP + Feature-based architecture, same API contract, same SQL migrations — chỉ
khác ngôn ngữ và framework. Frontend (`boilerplate/frontend`) dùng chung vì chỉ
gọi REST API.

## Features

- **JWT Authentication** with access token (15min) + refresh token (45 days)
- **Refresh Token Rotation** - automatic rotation on every refresh
- **Access Token Blacklist** - immediate revocation on logout using jti
- **Google OAuth** - both ID token and authorization code flow
- **Email Verification** - token-based email confirmation
- **Password Reset** - OTP-based password reset via email
- **Rate Limiting** - login, email, and OTP endpoints protected (slowapi)
- **Login Logging** - track user login history for analytics
- **Error Middleware** - centralized error handling with custom error classes
- **Bank Transfer Payment (SePay)** - QR code via VietQR, HMAC webhook, idempotent processing

## Architecture

```
src/
├── main.py                     # Entry point (create_app, lifespan, routers)
├── features/
│   ├── auth/
│   │   ├── controllers/        # HTTP request handlers (endpoint functions)
│   │   ├── models/             # Database operations (TODO: implement)
│   │   ├── routes/             # APIRouter definitions (requireAuth; rate limit qua decorator ở controller)
│   │   ├── schemas/            # Pydantic request models
│   │   └── services/           # Business logic
│   └── payment/
│       ├── controllers/        # HTTP request handlers
│       ├── models/             # Database operations (TODO: implement)
│       ├── routes/             # APIRouter definitions (+ webhook router)
│       ├── schemas/            # Pydantic request models
│       └── services/           # Business logic
├── core/
│   ├── config/                 # JWT & payment configuration
│   ├── database/               # asyncpg pool setup (get_db dependency)
│   └── middleware/             # auth_deps (requireAuth), rate limiters, error handler
└── shared/
    └── helpers/                # errors (AppError...), request helpers
```

Mirror mapping soạn từ bản Express:

| Express (`boilerplate/backend/nodejs`) | FastAPI (`boilerplate/backend/fastapi`) |
| -------------------------------- | ------------------------------- |
| `src/index.js`                   | `src/main.py`                   |
| `core/middleware/authMiddleware.js` | `core/middleware/auth_deps.py` (FastAPI dependency thay middleware) |
| `express-rate-limit`             | `slowapi`                       |
| `jsonwebtoken`                   | `PyJWT`                         |
| `bcryptjs`                       | `bcrypt`                        |
| `google-auth-library`            | `google-auth`                   |
| `pg` (node-postgres)             | `asyncpg` (cùng cú pháp `$1/$2`) |
| `req.body` thô                   | Pydantic schemas (`schemas/`)   |
| `req.user` (middleware gán)      | `request.state.user`            |
| webhook mount trước `express.json()` | `await request.body()` (không cần mount riêng) |

## Quick Start

### 1. Setup environment

```bash
cd boilerplate/backend/fastapi
python -m venv .venv
# Windows: .venv\Scripts\activate   |   Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your values
```

### 2. Setup database

```bash
# Run migrations (in order)
psql -U postgres -d dbname -f database/migrations/001_create_users_table.sql
psql -U postgres -d dbname -f database/migrations/002_create_user_profiles_table.sql
psql -U postgres -d dbname -f database/migrations/003_create_refresh_tokens_table.sql
# ... 004, 005, 006, 007 ...
psql -U postgres -d dbname -f database/migrations/008_create_payment_requests_table.sql
psql -U postgres -d dbname -f database/migrations/009_create_payment_transactions_table.sql
```

### 3. Implement database models

Replace the `raise NotImplementedError("TODO: Implement with your database client")`
in `src/features/auth/models/` with real asyncpg queries (SQL comments đã gợi ý sẵn).
Truyền connection vào từ `get_db` dependency (`db: asyncpg.Connection = Depends(get_db)`).

### 4. Start server

```bash
uvicorn src.main:app --reload --port 3000
# Hoặc: python src/main.py
```

Docs tại `http://localhost:3000/docs` (Swagger) / `http://localhost:3000/redoc`.

## API Endpoints

### Auth (`/auth`)
- `POST /auth/login` - Login with email/phone + password (rate limit 10/15min)
- `POST /auth/register` - Register new account (rate limit 5/15min)
- `POST /auth/verify-email` - Verify email with token
- `POST /auth/forgot-password` - Request password reset OTP (rate limit 5/15min)
- `POST /auth/reset-password` - Reset password with OTP (rate limit 5/15min)
- `POST /auth/resend-verification` - Resend verification email (rate limit 5/15min)
- `POST /auth/google` - Google auth with ID token
- `POST /auth/google/complete-signup` - Complete Google signup
- `POST /auth/google/code` - Google auth with authorization code
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` *(protected)* - Logout from current device
- `POST /auth/logout-all` *(protected)* - Logout from all devices
- `GET /auth/me` *(protected)* - Get current user info

### Payment (`/api/payments`) — đều cần auth
- `POST /api/payments` - Create payment request + return QR
- `GET /api/payments/{id}` - Poll payment status
- `POST /api/payments/{id}/cancel` - Cancel pending request

### Webhook (`/api/webhooks`)
- `POST /api/webhooks/payment` - Payment gateway webhook (HMAC signature protected)
- `GET /api/webhooks/test` - Test webhook endpoint
- `POST /api/webhooks/simulate-payment` - Simulate payment (dev only)

## Differences từ bản Express

1. **Validation**: Express dùng `req.body` thô (thiếu field → 400). FastAPI dùng
   Pydantic → thiếu field/sai kiểu trả **422** `{"error": "Dữ liệu không hợp lệ."}`.
2. **Rate limit headers**: slowapi tự gắn `X-RateLimit-*` headers.
3. **Rate limit response**: body chuẩn hoá `{"error": "..."}` status **429**.
4. **`POST /auth/login`** chỉ nhận JSON; không hỗ trợ form-urlencoded.
5. **Webhook raw body**: đọc trực tiếp `await request.body()`, không cần mount
   trước body parser như Express.

## Customization

- **Token expiration**: `src/core/config/jwt.py` (`JWT_EXPIRES_SECONDS`, `JWT_REFRESH_EXPIRES_SECONDS`)
- **Payment plans / prefix**: `src/core/config/payment.py`
- **Post-payment logic**: `src/features/payment/services/payment_service.py` (`process_payment_completion`)
- **Email service**: `src/features/auth/services/auth_service.py` (NOTE comments)

## License

MIT
