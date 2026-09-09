"""Profile model — DB ops thuần (asyncpg). Mirror profileModel.js."""

import re
from typing import Dict, Optional


async def resolve_user(identifier: str, db) -> Optional[int]:
    numeric = bool(re.fullmatch(r"\d+", str(identifier)))
    row = await db.fetchrow(
        f"SELECT id FROM users WHERE {'id = $1' if numeric else 'slug = $1'} AND deleted_at IS NULL",
        int(identifier) if numeric else identifier,
    )
    return row["id"] if row else None


async def fetch_public_profile(user_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        """
        SELECT u.id, u.username, u.slug, u.created_at,
               p.full_name, p.avatar_url, p.bio, p.is_verified, p.extra
        FROM users u
        JOIN user_profiles p ON p.user_id = u.id
        WHERE u.id = $1 AND u.deleted_at IS NULL AND u.status = 'ACTIVE'
        """,
        user_id,
    )
    return dict(row) if row else None


async def fetch_private_profile(user_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        """
        SELECT u.id, u.email, u.username, u.slug, u.phone, u.status,
               u.email_verified, u.created_at,
               p.full_name, p.avatar_url, p.bio, p.language, p.extra
        FROM users u
        JOIN user_profiles p ON p.user_id = u.id
        WHERE u.id = $1 AND u.deleted_at IS NULL
        """,
        user_id,
    )
    return dict(row) if row else None


async def update_profile(user_id: int, fields: Dict, phone_update: Dict, db) -> Optional[Dict]:
    allowed = ("full_name", "bio", "avatar_url", "extra")
    entries = [(k, v) for k, v in fields.items() if k in allowed]
    if not entries and not phone_update.get("provided"):
        return await fetch_private_profile(user_id, db)

    async with db.transaction():
        if phone_update.get("provided"):
            await db.execute(
                "UPDATE users SET phone = $1, updated_at = now() WHERE id = $2",
                phone_update["value"],
                user_id,
            )
            entries = entries + [("phone", phone_update["value"])]
        if entries:
            assignments = ", ".join(
                f"{k} = ${i + 1}::jsonb" if k == "extra" else f"{k} = ${i + 1}"
                for i, (k, _) in enumerate(entries)
            )
            values = [v for _, v in entries]
            values.append(user_id)
            await db.execute(
                f"UPDATE user_profiles SET {assignments}, updated_at = now() WHERE user_id = ${len(values)}",
                *values,
            )
    return await fetch_private_profile(user_id, db)


async def fetch_password_hash(user_id: int, db) -> Optional[str]:
    row = await db.fetchrow(
        "SELECT password_hash FROM users WHERE id = $1 AND deleted_at IS NULL", user_id
    )
    return row["password_hash"] if row else None


async def change_password(user_id: int, password_hash: str, db) -> None:
    async with db.transaction():
        await db.execute(
            "UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2",
            password_hash,
            user_id,
        )
        await db.execute(
            "UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
            user_id,
        )


async def email_exists(email: str, exclude_user_id: int, db) -> bool:
    row = await db.fetchrow(
        "SELECT 1 FROM users WHERE lower(email) = lower($1) AND id <> $2 AND deleted_at IS NULL",
        email,
        exclude_user_id,
    )
    return row is not None


async def change_email(user_id: int, email: str, token: str, db) -> None:
    async with db.transaction():
        await db.execute(
            """
            UPDATE users SET email = $1, email_verified = false,
              email_verified_at = NULL, updated_at = now() WHERE id = $2
            """,
            email,
            user_id,
        )
        await db.execute("DELETE FROM email_verification_tokens WHERE user_id = $1", user_id)
        await db.execute(
            """
            INSERT INTO email_verification_tokens (user_id, token, expires_at)
            VALUES ($1, $2, now() + interval '24 hours')
            """,
            user_id,
            token,
        )
        await db.execute(
            "UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
            user_id,
        )


async def revoke_current_access_token(user_id: int, jti: str, expires_at, db) -> None:
    if not jti or not expires_at:
        return
    await db.execute("DELETE FROM revoked_access_tokens WHERE expires_at < (now() AT TIME ZONE 'UTC')")
    await db.execute(
        """
        INSERT INTO revoked_access_tokens (user_id, jti, expires_at)
        VALUES ($1, $2, $3) ON CONFLICT (jti) DO NOTHING
        """,
        user_id,
        jti,
        expires_at,
    )


async def deactivate_account(user_id: int, db) -> None:
    async with db.transaction():
        await db.execute(
            """
            UPDATE users SET status = 'DEACTIVATED', deleted_at = now(), updated_at = now()
            WHERE id = $1 AND deleted_at IS NULL
            """,
            user_id,
        )
        await db.execute(
            "UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
            user_id,
        )
