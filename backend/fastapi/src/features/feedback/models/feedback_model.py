"""Feedback model — DB ops thuần (asyncpg). Mirror feedbackModel.js."""

from typing import Dict, List, Optional


async def insert_feedback(
    user_id: Optional[int], type_: str, content: str, image_url: Optional[str], db
) -> Dict:
    row = await db.fetchrow(
        """
        INSERT INTO feedback (user_id, type, content, image_url)
        VALUES ($1, $2, $3, $4)
        RETURNING id, type, content, image_url, status, created_at
        """,
        user_id,
        type_,
        content,
        image_url,
    )
    return dict(row)


def _where(status: Optional[str], type_: Optional[str], prefix: str = "f."):
    params: list = []
    conditions: list = []
    if status:
        params.append(status)
        conditions.append(f"{prefix}status = ${len(params)}")
    if type_:
        params.append(type_)
        conditions.append(f"{prefix}type = ${len(params)}")
    return (f"WHERE {' AND '.join(conditions)}" if conditions else ""), params


async def fetch_feedback(
    status: Optional[str], type_: Optional[str], limit: int, offset: int, db
) -> List[Dict]:
    where, params = _where(status, type_)
    rows = await db.fetch(
        f"""
        SELECT f.id, f.user_id, f.type, f.content, f.image_url, f.status, f.admin_note,
               f.created_at, f.updated_at, u.username, p.full_name
        FROM feedback f
        LEFT JOIN users u ON u.id = f.user_id
        LEFT JOIN user_profiles p ON p.user_id = f.user_id
        {where}
        ORDER BY f.created_at DESC
        LIMIT ${len(params) + 1} OFFSET ${len(params) + 2}
        """,
        *params,
        limit,
        offset,
    )
    return [dict(r) for r in rows]


async def count_feedback(status: Optional[str], type_: Optional[str], db) -> int:
    where, params = _where(status, type_, prefix="")
    row = await db.fetchrow(f"SELECT COUNT(*)::int AS total FROM feedback {where}", *params)
    return row["total"]


async def fetch_own_feedback(user_id: int, limit: int, offset: int, db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT id, type, content, image_url, status, admin_note, created_at, updated_at
        FROM feedback WHERE user_id = $1
        ORDER BY created_at DESC LIMIT $2 OFFSET $3
        """,
        user_id,
        limit,
        offset,
    )
    return [dict(r) for r in rows]


async def count_own_feedback(user_id: int, db) -> int:
    row = await db.fetchrow(
        "SELECT COUNT(*)::int AS total FROM feedback WHERE user_id = $1", user_id
    )
    return row["total"]


async def update_feedback(
    feedback_id: str, status: Optional[str], admin_note: Optional[str], db
) -> Optional[Dict]:
    row = await db.fetchrow(
        """
        UPDATE feedback SET
          status = COALESCE($1, status),
          admin_note = COALESCE($2, admin_note),
          updated_at = now()
        WHERE id = $3
        RETURNING id, user_id, type, content, image_url, status, admin_note, created_at, updated_at
        """,
        status,
        admin_note,
        feedback_id,
    )
    return dict(row) if row else None
