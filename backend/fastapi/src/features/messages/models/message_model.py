"""Message model — DB ops thuần (asyncpg). Mirror messageModel.js."""

from typing import Dict, List, Optional


def _canonical_pair(a, b):
    return (a, b) if int(a) < int(b) else (b, a)


async def find_active_user(user_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        "SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL AND status = 'ACTIVE'",
        user_id,
    )
    return dict(row) if row else None


async def find_conversation(a, b, db) -> Optional[Dict]:
    u1, u2 = _canonical_pair(a, b)
    row = await db.fetchrow(
        "SELECT id FROM conversations WHERE user1_id = $1 AND user2_id = $2", u1, u2
    )
    return dict(row) if row else None


async def get_or_create_conversation(a, b, db) -> str:
    u1, u2 = _canonical_pair(a, b)
    row = await db.fetchrow(
        """
        INSERT INTO conversations (user1_id, user2_id)
        VALUES ($1, $2)
        ON CONFLICT (user1_id, user2_id) DO UPDATE SET user1_id = EXCLUDED.user1_id
        RETURNING id
        """,
        u1,
        u2,
    )
    return row["id"]


async def fetch_conversations(user_id: int, limit: int, offset: int, db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT c.id, c.last_message_at, c.created_at,
               other.id AS other_user_id, other.username, other.slug,
               profile.full_name, profile.avatar_url,
               latest.content AS last_message,
               latest.sender_id AS last_sender_id,
               latest.created_at AS last_message_created_at,
               COUNT(unread.id)::integer AS unread_count
        FROM conversations c
        JOIN users other ON other.id = CASE WHEN c.user1_id = $1 THEN c.user2_id ELSE c.user1_id END
        LEFT JOIN user_profiles profile ON profile.user_id = other.id
        LEFT JOIN LATERAL (
          SELECT content, sender_id, created_at FROM messages
          WHERE conversation_id = c.id ORDER BY created_at DESC, id DESC LIMIT 1
        ) latest ON true
        LEFT JOIN messages unread ON unread.conversation_id = c.id
          AND unread.sender_id <> $1 AND unread.read_at IS NULL
        WHERE (c.user1_id = $1 OR c.user2_id = $1) AND other.deleted_at IS NULL
        GROUP BY c.id, other.id, profile.full_name, profile.avatar_url,
                 latest.content, latest.sender_id, latest.created_at
        ORDER BY c.last_message_at DESC NULLS LAST, c.created_at DESC
        LIMIT $2 OFFSET $3
        """,
        user_id,
        limit,
        offset,
    )
    return [dict(r) for r in rows]


async def count_conversations(user_id: int, db) -> int:
    row = await db.fetchrow(
        """
        SELECT COUNT(*)::integer AS total
        FROM conversations c
        JOIN users other ON other.id = CASE WHEN c.user1_id = $1 THEN c.user2_id ELSE c.user1_id END
        WHERE (c.user1_id = $1 OR c.user2_id = $1) AND other.deleted_at IS NULL
        """,
        user_id,
    )
    return row["total"]


async def fetch_messages(conversation_id: str, limit: int, offset: int, db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT id, conversation_id, sender_id, content, read_at, created_at
        FROM messages WHERE conversation_id = $1
        ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3
        """,
        conversation_id,
        limit,
        offset,
    )
    return [dict(r) for r in rows]


async def count_messages(conversation_id: str, db) -> int:
    row = await db.fetchrow(
        "SELECT COUNT(*)::integer AS total FROM messages WHERE conversation_id = $1",
        conversation_id,
    )
    return row["total"]


async def mark_messages_read(conversation_id: str, reader_id: int, db) -> List[Dict]:
    rows = await db.fetch(
        """
        UPDATE messages SET read_at = now()
        WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL
        RETURNING id, sender_id, read_at
        """,
        conversation_id,
        reader_id,
    )
    return [dict(r) for r in rows]


async def create_message(sender_id: int, receiver_id: int, content: str, db) -> Dict:
    conversation_id = await get_or_create_conversation(sender_id, receiver_id, db)
    async with db.transaction():
        row = await db.fetchrow(
            """
            INSERT INTO messages (conversation_id, sender_id, content)
            VALUES ($1, $2, $3)
            RETURNING id, conversation_id, sender_id, content, read_at, created_at
            """,
            conversation_id,
            sender_id,
            content,
        )
        await db.execute(
            "UPDATE conversations SET last_message_at = now(), updated_at = now() WHERE id = $1",
            conversation_id,
        )
    return dict(row)


async def delete_owned_messages(ids: List[str], sender_id: int, db) -> List[Dict]:
    rows = await db.fetch(
        """
        DELETE FROM messages WHERE id = ANY($1::uuid[]) AND sender_id = $2
        RETURNING id, conversation_id
        """,
        ids,
        sender_id,
    )
    conversation_ids = list({r["conversation_id"] for r in rows})
    if conversation_ids:
        await db.execute(
            """
            UPDATE conversations c SET
              last_message_at = (SELECT MAX(created_at) FROM messages WHERE conversation_id = c.id),
              updated_at = now()
            WHERE c.id = ANY($1::uuid[])
            """,
            conversation_ids,
        )
    return [dict(r) for r in rows]
