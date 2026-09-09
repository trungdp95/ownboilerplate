"""Block model — DB ops thuần (asyncpg). Mirror blockModel.js."""

from typing import Dict, List, Optional, Set


async def find_active_user(user_id: int, db) -> Optional[Dict]:
    row = await db.fetchrow(
        "SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL AND status = 'ACTIVE'",
        user_id,
    )
    return dict(row) if row else None


async def insert_block(blocker_id: int, blocked_id: int, db) -> None:
    await db.execute(
        """
        INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2)
        ON CONFLICT (blocker_id, blocked_id) DO NOTHING
        """,
        blocker_id,
        blocked_id,
    )


async def delete_block(blocker_id: int, blocked_id: int, db) -> int:
    result = await db.execute(
        "DELETE FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2",
        blocker_id,
        blocked_id,
    )
    # asyncpg trả "DELETE <n>"
    return int(result.split()[-1]) if result else 0


async def fetch_blocks(blocker_id: int, limit: int, offset: int, db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT u.id, up.full_name, up.avatar_url, ub.created_at AS blocked_at
        FROM user_blocks ub
        JOIN users u ON u.id = ub.blocked_id
        LEFT JOIN user_profiles up ON up.user_id = ub.blocked_id
        WHERE ub.blocker_id = $1
        ORDER BY ub.created_at DESC
        LIMIT $2 OFFSET $3
        """,
        blocker_id,
        limit,
        offset,
    )
    return [dict(r) for r in rows]


async def count_blocks(blocker_id: int, db) -> int:
    row = await db.fetchrow(
        "SELECT COUNT(*)::int AS total FROM user_blocks WHERE blocker_id = $1", blocker_id
    )
    return row["total"]


async def block_status(viewer_id: int, other_id: int, db) -> Dict[str, bool]:
    row = await db.fetchrow(
        """
        SELECT
          bool_or(blocker_id = $1 AND blocked_id = $2) AS you_blocked_them,
          bool_or(blocker_id = $2 AND blocked_id = $1) AS they_blocked_you
        FROM user_blocks
        WHERE (blocker_id = $1 AND blocked_id = $2)
           OR (blocker_id = $2 AND blocked_id = $1)
        """,
        viewer_id,
        other_id,
    )
    return {
        "you_blocked_them": bool(row and row["you_blocked_them"]),
        "they_blocked_you": bool(row and row["they_blocked_you"]),
    }


async def exists_either_way(a_id: int, b_id: int, db) -> bool:
    row = await db.fetchrow(
        """
        SELECT 1 FROM user_blocks
        WHERE (blocker_id = $1 AND blocked_id = $2)
           OR (blocker_id = $2 AND blocked_id = $1)
        LIMIT 1
        """,
        a_id,
        b_id,
    )
    return row is not None


async def blocked_ids_among(viewer_id: int, other_ids: List[int], db) -> Set[int]:
    if not other_ids:
        return set()
    rows = await db.fetch(
        """
        SELECT blocker_id, blocked_id FROM user_blocks
        WHERE (blocker_id = $1 AND blocked_id = ANY($2::int[]))
           OR (blocked_id = $1 AND blocker_id = ANY($2::int[]))
        """,
        viewer_id,
        other_ids,
    )
    blocked: Set[int] = set()
    for r in rows:
        blocked.add(r["blocked_id"] if r["blocker_id"] == viewer_id else r["blocker_id"])
    return blocked
