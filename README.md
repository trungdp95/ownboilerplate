# Auth Boilerplate

Authentication boilerplate for Next.js + Node.js/Express applications following SRP + Feature-based architecture.

## CI/CD

Node.js backend được kiểm tra, build Docker image và publish lên GitHub Container
Registry bằng GitHub Actions. Xem hướng dẫn cấu hình deploy trong
[`docs/CI_CD.md`](docs/CI_CD.md).

> **Backend variants:** bản Express nằm ở `backend/`, bản **FastAPI (Python)** nằm ở `fastapi/` — cùng API contract, cùng SQL migrations, cùng cấu trúc feature-based. Frontend dùng chung cho cả hai.
>
> **Frontend variants:** bản **Next.js** nằm ở `frontend/`, bản **Flutter (Dart)** nằm ở `frontend_flutter/` — cùng quy tắc SRP + feature-based + shared components. Xem `frontend_flutter/README.md`.

## Features

- **JWT Authentication** with access token (15min) + refresh token (45 days)
- **Refresh Token Rotation** - automatic rotation on every refresh
- **Access Token Blacklist** - immediate revocation on logout using jti
- **Google OAuth** - both ID token and authorization code flow
- **Email Verification** - token-based email confirmation
- **Password Reset** - OTP-based password reset via email
- **Rate Limiting** - login, email, and OTP endpoints protected
- **Proactive Token Refresh** - client-side auto-refresh before expiration
- **Login Logging** - track user login history for analytics
- **Error Middleware** - centralized error handling with custom error classes

## Architecture

### Backend (Node.js/Express)
```
backend/src/
├── features/auth/
│   ├── controllers/     # HTTP request handlers
│   ├── models/          # Database operations
│   ├── services/        # Business logic
│   └── routes/          # Route definitions
├── core/
│   ├── config/          # JWT configuration
│   ├── middleware/      # Auth & rate limiting
│   └── database/        # DB connection setup
└── database/migrations/ # SQL migrations
```

### Frontend (Next.js App Router)
```
frontend/src/
├── features/auth/
│   ├── hooks/           # React hooks (useLogin, useRegister)
│   ├── actions.ts       # Server actions / API calls
│   ├── schema.ts        # Zod validation schemas
│   ├── types.ts         # TypeScript types
│   └── components/      # Auth-specific components
├── core/
│   ├── api/             # API client & fetch interceptor
│   ├── utils/           # Auth utilities (token management)
│   └── providers/       # React providers
└── app/                 # Next.js App Router
```

### Backend (FastAPI/Python)
```
fastapi/src/
├── features/auth/
│   ├── controllers/     # HTTP request handlers (endpoint functions)
│   ├── models/          # Database operations (asyncpg / ORM)
│   ├── services/        # Business logic
│   ├── schemas/         # Pydantic request models
│   └── routes/          # APIRouter definitions
├── core/
│   ├── config/          # JWT & payment configuration
│   ├── middleware/      # Auth dependencies, rate limiting, error handler
│   └── database/        # asyncpg pool setup
└── shared/
    └── helpers/         # Custom errors, request helpers
```
Xem `fastapi/README.md` để biết chi tiết và mapping với bản Express.

## Quick Start

### Backend

1. **Navigate to backend directory:**
```bash
cd boilerplate/backend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Setup environment variables:**
```bash
cp .env.example .env
# Edit .env with your values
```

Required variables:
```env
DATABASE_URL=postgresql://user:password@host:5432/dbname
JWT_SECRET=your_jwt_secret_min_32_chars
JWT_REFRESH_SECRET=your_refresh_secret_min_32_chars
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
PORT=3000
```

4. **Setup database:**
```bash
# Create database
createdb homematch

# Run migrations (in order)
psql -U postgres -d homematch -f database/migrations/001_create_users_table.sql
psql -U postgres -d homematch -f database/migrations/002_create_user_profiles_table.sql
psql -U postgres -d homematch -f database/migrations/003_create_refresh_tokens_table.sql
psql -U postgres -d homematch -f database/migrations/004_create_revoked_access_tokens_table.sql
psql -U postgres -d homematch -f database/migrations/005_create_email_verification_tokens_table.sql
psql -U postgres -d homematch -f database/migrations/006_create_password_reset_tokens_table.sql
psql -U postgres -d homematch -f database/migrations/007_create_login_logs_table.sql
```

5. **Implement database models:**
   - Replace `TODO` comments in `src/features/auth/models/` with actual database queries
   - The boilerplate uses `pg` (node-postgres) but you can use Prisma, Sequelize, etc.

6. **Start server:**
```bash
npm run dev    # Development with hot reload
npm start      # Production
```

Server will run on `http://localhost:3000`

### Frontend

1. **Navigate to frontend directory:**
```bash
cd boilerplate/frontend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Setup environment variables:**
```bash
cp .env.example .env.local
# Edit .env.local with your values
```

Required variables:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

4. **Create basic app structure:**
```bash
# Create app directory structure
mkdir -p app/layout.tsx app/page.tsx
```

5. **Add AuthRefreshProvider to root layout:**
```tsx
import AuthRefreshProvider from '@/core/providers/AuthRefreshProvider';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <AuthRefreshProvider>
          {children}
        </AuthRefreshProvider>
      </body>
    </html>
  );
}
```

6. **Start development server:**
```bash
npm run dev
```

Frontend will run on `http://localhost:3001` (make sure to change port if backend is also on 3000)

## Usage

### Login Example

```tsx
'use client';
import { useLogin } from '@/features/auth/hooks/useLogin';

export default function LoginForm() {
  const { identifier, setIdentifier, password, setPassword, loading, error, submit } = useLogin();

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <input 
        value={identifier} 
        onChange={(e) => setIdentifier(e.target.value)}
        placeholder="Email or phone"
      />
      <input 
        type="password"
        value={password} 
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
      />
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
}
```

### Protected API Route

```javascript
import { requireAuth } from './src/core/middleware/authMiddleware.js';

app.get('/api/protected', requireAuth, (req, res) => {
  res.json({ message: 'Protected data', user: req.user });
});
```

### Auth Check in Component

```tsx
import { getToken, getUser } from '@/core/utils/auth';

export default function Profile() {
  const token = getToken();
  const user = getUser();

  if (!token) {
    return <div>Please login</div>;
  }

  return <div>Welcome, {user?.full_name}</div>;
}
```

## API Endpoints

### Public
- `POST /auth/login` - Login with email/phone + password
- `POST /auth/register` - Register new account
- `POST /auth/verify-email` - Verify email with token
- `POST /auth/forgot-password` - Request password reset OTP
- `POST /auth/reset-password` - Reset password with OTP
- `POST /auth/resend-verification` - Resend verification email
- `POST /auth/google` - Google auth with ID token
- `POST /auth/google/code` - Google auth with authorization code
- `POST /auth/google/complete-signup` - Complete Google signup
- `POST /auth/refresh` - Refresh access token

### Protected (require auth)
- `POST /auth/logout` - Logout from current device
- `POST /auth/logout-all` - Logout from all devices
- `GET /auth/me` - Get current user info

## Security Features

1. **JWT with jti** - Each access token has unique ID for blacklisting
2. **Refresh token rotation** - Old token revoked on refresh
3. **Access token blacklist** - Immediate revocation on logout
4. **Rate limiting** - Prevent brute force attacks
5. **Password hashing** - bcrypt with 12 rounds
6. **Error middleware** - Centralized error handling with proper status codes

## Customization

### Change token expiration
Edit `backend/src/core/config/jwt.js`:
```javascript
export const JWT_EXPIRES = '30m'; // Change from 15m
export const JWT_REFRESH_EXPIRES = '60d'; // Change from 45d
```

### Add custom fields to user
Update `backend/src/features/auth/models/authModel.js` and database migrations.

### Custom email service
Replace email sending logic in `backend/src/features/auth/services/authService.js`.

## Project Structure

```
boilerplate/
├── backend/
│   ├── src/
│   │   ├── features/auth/
│   │   │   ├── controllers/
│   │   │   ├── models/
│   │   │   ├── services/
│   │   │   └── routes/
│   │   ├── core/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   └── middleware/
│   │   ├── shared/
│   │   │   └── helpers/
│   │   └── index.js
│   ├── database/migrations/
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
├── fastapi/
│   ├── src/
│   │   ├── features/auth/
│   │   │   ├── controllers/
│   │   │   ├── models/
│   │   │   ├── services/
│   │   │   ├── schemas/
│   │   │   └── routes/
│   │   ├── features/payment/
│   │   ├── core/
│   │   ├── shared/
│   │   └── main.py
│   ├── database/migrations/
│   ├── requirements.txt
│   ├── .env.example
│   └── .gitignore
├── frontend/
│   ├── src/
│   │   ├── features/auth/
│   │   ├── core/
│   │   ├── shared/
│   │   └── app/
│   ├── package.json
│   ├── next.config.js
│   ├── tsconfig.json
│   ├── .env.example
│   └── .gitignore
├── ARCHITECTURE.md
├── README_PAYMENT.md
└── README.md
```

## License

MIT

## Usage

### Login Example

```tsx
'use client';
import { useLogin } from '@/features/auth/hooks/useLogin';

export default function LoginForm() {
  const { identifier, setIdentifier, password, setPassword, loading, error, submit } = useLogin();

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <input 
        value={identifier} 
        onChange={(e) => setIdentifier(e.target.value)}
        placeholder="Email or phone"
      />
      <input 
        type="password"
        value={password} 
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
      />
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
}
```

### Protected API Route

```javascript
import { requireAuth } from '@/core/middleware/authMiddleware';

app.get('/api/protected', requireAuth, (req, res) => {
  res.json({ message: 'Protected data', user: req.user });
});
```

### Auth Check in Component

```tsx
import { getToken, getUser } from '@/core/utils/auth';

export default function Profile() {
  const token = getToken();
  const user = getUser();

  if (!token) {
    return <div>Please login</div>;
  }

  return <div>Welcome, {user?.full_name}</div>;
}
```

## API Endpoints

### Public
- `POST /auth/login` - Login with email/phone + password
- `POST /auth/register` - Register new account
- `POST /auth/verify-email` - Verify email with token
- `POST /auth/forgot-password` - Request password reset OTP
- `POST /auth/reset-password` - Reset password with OTP
- `POST /auth/resend-verification` - Resend verification email
- `POST /auth/google` - Google auth with ID token
- `POST /auth/google/code` - Google auth with authorization code
- `POST /auth/google/complete-signup` - Complete Google signup
- `POST /auth/refresh` - Refresh access token

### Protected (require auth)
- `POST /auth/logout` - Logout from current device
- `POST /auth/logout-all` - Logout from all devices
- `GET /auth/me` - Get current user info

## Security Features

1. **JWT with jti** - Each access token has unique ID for blacklisting
2. **Refresh token rotation** - Old token revoked on refresh
3. **Access token blacklist** - Immediate revocation on logout
4. **Rate limiting** - Prevent brute force attacks
5. **Password hashing** - bcrypt with 12 rounds
6. **HTTP-only cookies** - Recommended for production (not implemented in boilerplate)

## Customization

### Change token expiration
Edit `backend/src/core/config/jwt.js`:
```javascript
export const JWT_EXPIRES = '30m'; // Change from 15m
export const JWT_REFRESH_EXPIRES = '60d'; // Change from 45d
```

### Add custom fields to user
Update `backend/src/features/auth/models/authModel.js` and database migrations.

### Custom email service
Replace email sending logic in `backend/src/features/auth/services/authService.js`.

## License

MIT
