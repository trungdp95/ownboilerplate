"""Report model — DB ops thuần (asyncpg). Mirror reportModel.js."""

from typing import Dict, List, Optional


async def user_exists(user_id: int, db) -> bool:
    row = await db.fetchrow(
        "SELECT 1 FROM users WHERE id = $1 AND deleted_at IS NULL", user_id
    )
    return row is not None


async def find_open_report(reporter_id: int, entity_type: str, entity_id: str, db) -> Optional[Dict]:
    row = await db.fetchrow(
        """
        SELECT id FROM reports
        WHERE reporter_id = $1 AND entity_type = $2 AND entity_id = $3 AND status = 'open'
        """,
        reporter_id,
        entity_type,
        str(entity_id),
    )
    return dict(row) if row else None


async def insert_report(
    reporter_id: int, entity_type: str, entity_id: str, reason: str, description: Optional[str], db
) -> Dict:
    row = await db.fetchrow(
        """
        INSERT INTO reports (reporter_id, entity_type, entity_id, reason, description)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, reporter_id, entity_type, entity_id, reason, description, status, created_at
        """,
        reporter_id,
        entity_type,
        str(entity_id),
        reason,
        description,
    )
    return dict(row)


async def find_report_by_id(report_id: str, db) -> Optional[Dict]:
    row = await db.fetchrow(
        """
        SELECT id, reporter_id, entity_type, entity_id, reason, description, status,
               created_at, resolved_at, resolved_by, resolution_notes
        FROM reports WHERE id = $1
        """,
        report_id,
    )
    return dict(row) if row else None


def _list_where(status: Optional[str], entity_type: Optional[str]):
    params: list = []
    conditions: list = []
    if status and status != "all":
        params.append(status)
        conditions.append(f"r.status = ${len(params)}")
    if entity_type:
        params.append(entity_type)
        conditions.append(f"r.entity_type = ${len(params)}")
    where = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    return where, params


async def fetch_reports(
    status: Optional[str], entity_type: Optional[str], limit: int, offset: int, db
) -> List[Dict]:
    where, params = _list_where(status, entity_type)
    rows = await db.fetch(
        f"""
        SELECT r.*, rep.email AS reporter_email, rp.full_name AS reporter_name
        FROM reports r
        LEFT JOIN users rep ON rep.id = r.reporter_id
        LEFT JOIN user_profiles rp ON rp.user_id = r.reporter_id
        {where}
        ORDER BY r.created_at DESC
        LIMIT ${len(params) + 1} OFFSET ${len(params) + 2}
        """,
        *params,
        limit,
        offset,
    )
    return [dict(r) for r in rows]


async def count_reports(status: Optional[str], entity_type: Optional[str], db) -> int:
    where, params = _list_where(status, entity_type)
    where = where.replace("r.", "")
    row = await db.fetchrow(f"SELECT COUNT(*)::int AS total FROM reports {where}", *params)
    return row["total"]


async def update_report_status(
    report_id: str, status: str, resolved_by: int, resolution_notes: Optional[str], db
) -> Optional[Dict]:
    row = await db.fetchrow(
        """
        UPDATE reports SET
          status = $1,
          resolved_at = CASE WHEN $1 IN ('resolved', 'rejected') THEN now() ELSE resolved_at END,
          resolved_by = $2,
          resolution_notes = COALESCE($3, resolution_notes)
        WHERE id = $4
        RETURNING id, reporter_id, entity_type, entity_id, reason, description, status,
                  created_at, resolved_at, resolved_by, resolution_notes
        """,
        status,
        resolved_by,
        resolution_notes,
        report_id,
    )
    return dict(row) if row else None
