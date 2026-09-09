"""Notification model — DB ops thuần (asyncpg). Mirror notificationModel.js."""

from typing import Dict, List, Optional


async def insert_notification(
    user_id: int, actor_id: Optional[int], type_: str, reference_id, content, db
) -> Dict:
    row = await db.fetchrow(
        """
        INSERT INTO notifications (user_id, actor_id, type, reference_id, content)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, user_id, actor_id, type, reference_id, content, created_at
        """,
        user_id,
        actor_id,
        type_,
        reference_id or None,
        content or None,
    )
    return dict(row)


async def fetch_actor(actor_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        "SELECT full_name, avatar_url FROM user_profiles WHERE user_id = $1", actor_id
    )
    return dict(row) if row else None


async def fetch_notifications(user_id: int, limit: int, offset: int, db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT n.id, n.user_id, n.actor_id, n.type, n.reference_id, n.content,
               n.read_at, n.created_at,
               u.username, p.full_name, p.avatar_url
        FROM notifications n
        LEFT JOIN users u ON u.id = n.actor_id
        LEFT JOIN user_profiles p ON p.user_id = u.id
        WHERE n.user_id = $1
        ORDER BY n.created_at DESC
        LIMIT $2 OFFSET $3
        """,
        user_id,
        limit,
        offset,
    )
    return [dict(r) for r in rows]


async def count_notifications(user_id: int, db) -> int:
    row = await db.fetchrow(
        "SELECT COUNT(*)::int AS total FROM notifications WHERE user_id = $1", user_id
    )
    return row["total"]


async def count_unread(user_id: int, db) -> int:
    row = await db.fetchrow(
        "SELECT COUNT(*)::int AS unread FROM notifications WHERE user_id = $1 AND read_at IS NULL",
        user_id,
    )
    return row["unread"]


async def mark_one_read(notification_id: str, user_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        "UPDATE notifications SET read_at = now() WHERE id = $1 AND user_id = $2 RETURNING *",
        notification_id,
        user_id,
    )
    return dict(row) if row else None


async def mark_all_read(user_id: int, db) -> None:
    await db.execute(
        "UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL",
        user_id,
    )


async def delete_notification(notification_id: str, user_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        "DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id",
        notification_id,
        user_id,
    )
    return dict(row) if row else None
