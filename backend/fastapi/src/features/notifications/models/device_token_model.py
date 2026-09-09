"""Device token model — FCM push. Mirror deviceTokenModel.js."""

from typing import Dict, List


async def upsert_device_token(user_id: int, token: str, platform: str, db) -> None:
    # 1 token vật lý chỉ thuộc 1 user tại 1 thời điểm.
    await db.execute("DELETE FROM device_tokens WHERE token = $1 AND user_id != $2", token, user_id)
    await db.execute(
        """
        INSERT INTO device_tokens (user_id, token, platform, updated_at)
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
        ON CONFLICT (user_id, token)
        DO UPDATE SET platform = $3, updated_at = CURRENT_TIMESTAMP
        """,
        user_id,
        token,
        platform,
    )


async def find_tokens_by_user(user_id: int, db) -> List[Dict]:
    rows = await db.fetch(
        "SELECT token, platform, user_id, updated_at FROM device_tokens WHERE user_id = $1",
        user_id,
    )
    return [dict(r) for r in rows]


async def find_admin_tokens(db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT dt.token, dt.platform, dt.user_id, dt.updated_at
        FROM device_tokens dt
        JOIN user_profiles up ON up.user_id = dt.user_id
        WHERE up.is_admin = TRUE
        """
    )
    return [dict(r) for r in rows]


async def delete_device_token(user_id: int, token: str, db) -> None:
    await db.execute(
        "DELETE FROM device_tokens WHERE user_id = $1 AND token = $2", user_id, token
    )


async def delete_dead_tokens(tokens: List[str], db) -> None:
    await db.execute("DELETE FROM device_tokens WHERE token = ANY($1::text[])", tokens)


async def list_device_tokens(user_id: int, db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT id, platform, LEFT(token, 20) || '...' AS token_preview, created_at
        FROM device_tokens WHERE user_id = $1
        """,
        user_id,
    )
    return [dict(r) for r in rows]
