"""Activity model — DB ops thuần (asyncpg). Mirror activityModel.js."""

from typing import Dict, List, Optional


async def insert_event(
    user_id: Optional[int], entity_type: str, entity_id: str, action: str, db
) -> None:
    await db.execute(
        """
        INSERT INTO activity_events (user_id, entity_type, entity_id, action)
        VALUES ($1, $2, $3, $4)
        """,
        user_id,
        entity_type,
        str(entity_id),
        action,
    )


async def aggregate_by_action(entity_type: str, entity_id: str, db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT action, COUNT(*)::int AS count
        FROM activity_events
        WHERE entity_type = $1 AND entity_id = $2
        GROUP BY action
        """,
        entity_type,
        str(entity_id),
    )
    return [dict(r) for r in rows]


async def trending(entity_type: str, period_hours: int, limit: int, db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT entity_id,
               COUNT(*)::int AS total,
               COUNT(*) FILTER (WHERE action = 'view')::int  AS views,
               COUNT(*) FILTER (WHERE action = 'like')::int  AS likes,
               COUNT(*) FILTER (WHERE action = 'save')::int  AS saves,
               COUNT(*) FILTER (WHERE action = 'share')::int AS shares,
               COUNT(DISTINCT user_id)::int AS unique_users
        FROM activity_events
        WHERE entity_type = $1
          AND created_at >= now() - ($2 || ' hours')::interval
        GROUP BY entity_id
        ORDER BY total DESC
        LIMIT $3
        """,
        entity_type,
        str(period_hours),
        limit,
    )
    return [dict(r) for r in rows]


def _history_where(user_id: int, entity_type: Optional[str], action: Optional[str]):
    params: list = [user_id]
    conditions = ["user_id = $1"]
    if entity_type:
        params.append(entity_type)
        conditions.append(f"entity_type = ${len(params)}")
    if action:
        params.append(action)
        conditions.append(f"action = ${len(params)}")
    return " AND ".join(conditions), params


async def fetch_history(
    user_id: int, entity_type: Optional[str], action: Optional[str], limit: int, offset: int, db
) -> List[Dict]:
    where, params = _history_where(user_id, entity_type, action)
    rows = await db.fetch(
        f"""
        SELECT id, entity_type, entity_id, action, created_at
        FROM activity_events
        WHERE {where}
        ORDER BY created_at DESC
        LIMIT ${len(params) + 1} OFFSET ${len(params) + 2}
        """,
        *params,
        limit,
        offset,
    )
    return [dict(r) for r in rows]


async def count_history(
    user_id: int, entity_type: Optional[str], action: Optional[str], db
) -> int:
    where, params = _history_where(user_id, entity_type, action)
    row = await db.fetchrow(
        f"SELECT COUNT(*)::int AS total FROM activity_events WHERE {where}", *params
    )
    return row["total"]
