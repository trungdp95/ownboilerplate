"""Audit model — DB ops thuần (asyncpg). Mirror auditModel.js."""

import json
from typing import Dict, List, Optional


async def insert_event(
    actor_id: Optional[int],
    action: str,
    entity_type: Optional[str],
    entity_id,
    meta: Optional[dict],
    ip: Optional[str],
    db,
) -> None:
    await db.execute(
        """
        INSERT INTO system_events (actor_id, action, entity_type, entity_id, meta, ip)
        VALUES ($1, $2, $3, $4, $5::jsonb, $6)
        """,
        actor_id,
        action,
        entity_type,
        str(entity_id) if entity_id is not None else None,
        json.dumps(meta or {}),
        ip,
    )


def _build_where(filters: Dict):
    params: list = []
    conditions: list = []
    if filters.get("actor_id") is not None:
        params.append(filters["actor_id"])
        conditions.append(f"e.actor_id = ${len(params)}")
    if filters.get("action"):
        params.append(filters["action"])
        conditions.append(f"e.action = ${len(params)}")
    if filters.get("entity_type"):
        params.append(filters["entity_type"])
        conditions.append(f"e.entity_type = ${len(params)}")
    if filters.get("entity_id") is not None:
        params.append(str(filters["entity_id"]))
        conditions.append(f"e.entity_id = ${len(params)}")
    where = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    return where, params


async def fetch_events(filters: Dict, limit: int, offset: int, db) -> List[Dict]:
    where, params = _build_where(filters)
    rows = await db.fetch(
        f"""
        SELECT e.id, e.actor_id, e.action, e.entity_type, e.entity_id, e.meta, e.ip, e.created_at,
               actor.email AS actor_email, ap.full_name AS actor_name
        FROM system_events e
        LEFT JOIN users actor ON actor.id = e.actor_id
        LEFT JOIN user_profiles ap ON ap.user_id = e.actor_id
        {where}
        ORDER BY e.created_at DESC
        LIMIT ${len(params) + 1} OFFSET ${len(params) + 2}
        """,
        *params,
        limit,
        offset,
    )
    result = []
    for r in rows:
        d = dict(r)
        if isinstance(d.get("meta"), str):
            try:
                d["meta"] = json.loads(d["meta"])
            except ValueError:
                pass
        result.append(d)
    return result


async def count_events(filters: Dict, db) -> int:
    where, params = _build_where(filters)
    row = await db.fetchrow(
        f"SELECT COUNT(*)::int AS total FROM system_events e {where}", *params
    )
    return row["total"]
