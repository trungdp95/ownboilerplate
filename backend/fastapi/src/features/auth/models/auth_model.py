"""
FastAPI auth model — database operations for authentication
All functions accept db: asyncpg.Connection parameter (FastAPI dependency injection)
"""

import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any


def _utcnow() -> datetime:
    """Naive UTC 'now'. The auth token tables use TIMESTAMP (without time zone)
    and asyncpg rejects tz-aware datetimes for those columns."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


async def find_user_by_email(email: str, db) -> Optional[Dict]:
    """Find user by email (including virtual users)"""
    row = await db.fetchrow("SELECT id, is_virtual FROM users WHERE email = $1", email)
    return dict(row) if row else None


async def find_user_by_username(username: str, db) -> Optional[Dict]:
    """Find user by username"""
    row = await db.fetchrow("SELECT id, is_virtual FROM users WHERE username = $1", username)
    return dict(row) if row else None


async def find_user_by_phone(phone, db) -> Optional[Dict]:
    """Find user by phone"""
    row = await db.fetchrow("SELECT id, is_virtual FROM users WHERE phone = $1", phone)
    return dict(row) if row else None


async def find_real_user_by_email(email: str, db) -> Optional[Dict]:
    """Find real (non-virtual) user by email"""
    row = await db.fetchrow("SELECT id FROM users WHERE email = $1 AND is_virtual = false", email)
    return dict(row) if row else None


async def find_real_user_by_phone(phone, db) -> Optional[Dict]:
    """Find real user by phone"""
    row = await db.fetchrow("SELECT id FROM users WHERE phone = $1 AND is_virtual = false", phone)
    return dict(row) if row else None


async def find_real_user_by_username(username: str, db) -> Optional[Dict]:
    """Find real user by username"""
    row = await db.fetchrow("SELECT id FROM users WHERE username = $1 AND is_virtual = false", username)
    return dict(row) if row else None


async def create_user_with_verification(data: dict, db) -> tuple[Dict, str]:
    """
    Create user + email verification token.
    Returns: (user_dict, verify_token)
    """
    # Generate verification token
    token = secrets.token_urlsafe(32)
    expires_at = _utcnow() + timedelta(hours=24)

    # Start transaction
    async with db.transaction():
        # Create user
        user_row = await db.fetchrow(
            """
            INSERT INTO users (email, username, phone, password_hash, role, is_virtual, email_verified)
            VALUES ($1, $2, $3, $4, $5, false, false)
            RETURNING id, email, role, username, status, created_at
            """,
            data.get('email'),
            data.get('username'),
            data.get('phone'),
            data.get('password_hash'),
            data.get('role', 'BUYER'),
        )

        # Create user profile (account_type is NOT NULL — service maps it from role)
        user_id = user_row['id']
        await db.execute(
            """
            INSERT INTO user_profiles (user_id, full_name, account_type, province_code)
            VALUES ($1, $2, $3, $4)
            """,
            user_id,
            data.get('full_name'),
            data.get('account_type', 'buyer'),
            data.get('province_code'),
        )

        # Create verification token
        await db.execute(
            """
            INSERT INTO email_verification_tokens (user_id, token, expires_at)
            VALUES ($1, $2, $3)
            """,
            user_id,
            token,
            expires_at,
        )

    return (dict(user_row), token)


async def find_user_for_login(identifier: str, db) -> Optional[Dict]:
    """
    Find user for login (by email, phone, or username)
    Returns joined user + profile data
    """
    base_query = """
        SELECT u.id, u.email, u.role, u.username, u.status, u.password_hash,
               p.full_name, p.phone, p.avatar_url
        FROM users u
        LEFT JOIN user_profiles p ON p.user_id = u.id
        WHERE u.deleted_at IS NULL AND
    """

    # Determine identifier type
    if '@' in identifier:
        sql = base_query + "u.email = $1"
        row = await db.fetchrow(sql, identifier)
    else:
        # Try as phone number (digits only)
        digits = ''.join(c for c in identifier if c.isdigit())
        if digits and len(digits) >= 9:
            sql = base_query + "u.phone = $1"
            row = await db.fetchrow(sql, int(digits))
        else:
            # Try as username
            sql = base_query + "u.username = $1"
            row = await db.fetchrow(sql, identifier)

    return dict(row) if row else None


async def is_email_verified(user_id, db) -> bool:
    """Check if user email is verified"""
    row = await db.fetchrow("SELECT email_verified FROM users WHERE id = $1", user_id)
    return bool(row and row['email_verified'])


async def touch_user_updated_at(user_id, db) -> None:
    """Update user's updated_at timestamp"""
    await db.execute("UPDATE users SET updated_at = now() WHERE id = $1", user_id)


async def find_google_login_user(email: str, picture: str, db) -> Optional[Dict]:
    """Find user for Google OAuth login"""
    row = await db.fetchrow(
        """
        SELECT u.id, u.email, u.role, u.status
        FROM users u
        WHERE u.email = $1 AND u.deleted_at IS NULL
        """,
        email,
    )
    return dict(row) if row else None


async def create_google_user(data: dict, db) -> Dict:
    """Create user from Google OAuth (email is already verified by Google)"""
    email = data.get('email')
    username = data.get('username') or (email.split('@')[0] if email else None)

    async with db.transaction():
        # Create user
        user_row = await db.fetchrow(
            """
            INSERT INTO users (email, username, phone, role, is_virtual, email_verified, email_verified_at)
            VALUES ($1, $2, $3, $4, false, true, now())
            RETURNING id, email, role, username, status, created_at
            """,
            email,
            username,
            data.get('phone'),
            data.get('role', 'BUYER'),
        )

        user_id = user_row['id']

        # Create user profile (account_type is NOT NULL — service maps it from role)
        await db.execute(
            """
            INSERT INTO user_profiles (user_id, full_name, avatar_url, account_type, province_code)
            VALUES ($1, $2, $3, $4, $5)
            """,
            user_id,
            data.get('full_name'),
            data.get('avatar_url'),
            data.get('account_type', 'buyer'),
            data.get('province_code'),
        )

    return dict(user_row)


async def create_password_reset_otp(user_id, otp: str, db) -> None:
    """Create password reset OTP token"""
    expires_at = _utcnow() + timedelta(minutes=15)

    async with db.transaction():
        # Delete any existing unused tokens
        await db.execute(
            "DELETE FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NULL",
            user_id,
        )

        # Insert new token
        await db.execute(
            """
            INSERT INTO password_reset_tokens (user_id, token, expires_at)
            VALUES ($1, $2, $3)
            """,
            user_id,
            otp,
            expires_at,
        )


async def find_valid_otp(email: str, otp: str, db) -> Optional[Dict]:
    """Find valid password reset OTP"""
    row = await db.fetchrow(
        """
        SELECT prt.id, prt.user_id
        FROM password_reset_tokens prt
        JOIN users u ON u.id = prt.user_id
        WHERE u.email = $1 AND prt.token = $2 AND prt.used_at IS NULL
              AND prt.expires_at > (now() AT TIME ZONE 'UTC')
        """,
        email,
        otp,
    )
    return dict(row) if row else None


async def update_password(user_id, new_password_hash: str, db) -> None:
    """Update user password"""
    await db.execute(
        "UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2",
        new_password_hash,
        user_id,
    )


async def mark_otp_used(token_id, db) -> None:
    """Mark password reset token as used"""
    await db.execute("UPDATE password_reset_tokens SET used_at = now() WHERE id = $1", token_id)


async def find_valid_email_token(token: str, db) -> Optional[Dict]:
    """Find valid email verification token"""
    row = await db.fetchrow(
        "SELECT user_id FROM email_verification_tokens WHERE token = $1 "
        "AND expires_at > (now() AT TIME ZONE 'UTC')",
        token,
    )
    return dict(row) if row else None


async def mark_email_verified(user_id, token: str, db) -> None:
    """Mark email as verified and delete token"""
    async with db.transaction():
        await db.execute(
            "UPDATE users SET email_verified = true, email_verified_at = now() WHERE id = $1",
            user_id,
        )
        await db.execute("DELETE FROM email_verification_tokens WHERE token = $1", token)


async def find_user_for_resend(email: str, db) -> Optional[Dict]:
    """Find user to resend verification email"""
    row = await db.fetchrow(
        """
        SELECT u.id, u.email_verified, p.full_name
        FROM users u
        LEFT JOIN user_profiles p ON p.user_id = u.id
        WHERE u.email = $1 AND u.deleted_at IS NULL
        """,
        email,
    )
    return dict(row) if row else None


async def replace_verification_token(user_id, db) -> str:
    """Delete old verification token and create new one"""
    token = secrets.token_urlsafe(32)
    expires_at = _utcnow() + timedelta(hours=24)

    async with db.transaction():
        await db.execute("DELETE FROM email_verification_tokens WHERE user_id = $1", user_id)
        await db.execute(
            """
            INSERT INTO email_verification_tokens (user_id, token, expires_at)
            VALUES ($1, $2, $3)
            """,
            user_id,
            token,
            expires_at,
        )

    return token


async def fetch_current_user(user_id, db) -> Optional[Dict]:
    """Fetch current logged-in user"""
    row = await db.fetchrow(
        """
        SELECT u.id, u.email, u.role, u.username, u.status, u.email_verified, u.created_at,
               p.full_name, p.phone, p.avatar_url, p.bio, p.is_verified
        FROM users u
        LEFT JOIN user_profiles p ON p.user_id = u.id
        WHERE u.id = $1 AND u.deleted_at IS NULL
        """,
        user_id,
    )
    return dict(row) if row else None


# ── Refresh tokens ────────────────────────────────────────────────────────────

async def save_refresh_token(user_id, token_hash: str, expires_at, db) -> None:
    """Save refresh token"""
    await db.execute(
        """
        INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
        VALUES ($1, $2, $3)
        """,
        user_id,
        token_hash,
        expires_at,
    )


async def find_refresh_token(token_hash: str, db) -> Optional[Dict]:
    """Find refresh token by hash"""
    row = await db.fetchrow(
        "SELECT id, user_id, expires_at, revoked_at FROM refresh_tokens WHERE token_hash = $1",
        token_hash,
    )
    return dict(row) if row else None


async def revoke_refresh_token(token_hash: str, db) -> None:
    """Revoke single refresh token"""
    await db.execute("UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1", token_hash)


async def revoke_all_user_refresh_tokens(user_id, db) -> None:
    """Revoke all user's refresh tokens"""
    await db.execute(
        "UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
        user_id,
    )
