"""Upload model — DB ops thuần (asyncpg). Mirror uploadModel.js."""

from typing import Dict, List, Optional


async def create_temp_upload(row: Dict, db) -> None:
    await db.execute(
        """
        INSERT INTO temp_uploads
          (id, user_id, original_name, mime_type, file_size, file_path, status, defer_processing, owner)
        VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8)
        """,
        row["id"],
        row["user_id"],
        row["original_name"],
        row["mime_type"],
        row["file_size"],
        row["file_path"],
        row["defer"],
        row["owner"],
    )


async def get_temp_upload(id_: str, db, user_id: Optional[int] = None) -> Optional[Dict]:
    params = [id_]
    where = "id = $1"
    if user_id:
        params.append(user_id)
        where += f" AND user_id = ${len(params)}"
    row = await db.fetchrow(f"SELECT * FROM temp_uploads WHERE {where}", *params)
    return dict(row) if row else None


async def get_temp_uploads_by_ids(ids: List[str], user_id: int, db) -> List[Dict]:
    rows = await db.fetch(
        "SELECT * FROM temp_uploads WHERE id = ANY($1::uuid[]) AND user_id = $2", ids, user_id
    )
    return [dict(r) for r in rows]


async def link_temp_upload(
    id_: str, entity_type: str, entity_id: str, db,
    sort_order=None, caption=None, is_featured=None,
) -> Optional[Dict]:
    row = await db.fetchrow(
        """
        UPDATE temp_uploads
        SET entity_type = $2, entity_id = $3,
            sort_order = COALESCE($4, sort_order),
            caption = COALESCE($5, caption),
            is_featured = COALESCE($6, is_featured)
        WHERE id = $1
        RETURNING *
        """,
        id_,
        entity_type,
        str(entity_id),
        sort_order,
        caption,
        is_featured,
    )
    return dict(row) if row else None


async def delete_temp_upload(id_: str, db) -> None:
    await db.execute("DELETE FROM temp_uploads WHERE id = $1", id_)


async def update_status(id_: str, status: str, db, error=None) -> None:
    await db.execute(
        """
        UPDATE temp_uploads SET status = $2, error = $3,
          processed_at = CASE WHEN $2 = 'done' THEN now() ELSE processed_at END
        WHERE id = $1
        """,
        id_,
        status,
        error,
    )


async def mark_done(id_: str, url: str, thumb: str, public_id: str, db) -> None:
    await db.execute(
        """
        UPDATE temp_uploads SET status = 'done', result_url = $2, result_thumb = $3,
          result_public_id = $4, error = NULL, processed_at = now()
        WHERE id = $1
        """,
        id_,
        url,
        thumb,
        public_id,
    )


async def list_stale_uploads(age_hours: int, owner, db) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT id, status, result_public_id FROM temp_uploads
        WHERE (
          (status = 'failed' AND created_at < now() - ($1 || ' hours')::interval)
          OR (status = 'done' AND entity_type IS NULL AND entity_id IS NULL
              AND created_at < now() - ($1 || ' hours')::interval)
          OR (defer_processing IS TRUE AND status = 'pending'
              AND entity_type IS NULL AND entity_id IS NULL
              AND created_at < now() - ($1 || ' hours')::interval)
        )
        AND (owner IS NULL OR owner = $2 OR created_at < now() - ($1 || ' hours')::interval)
        """,
        str(age_hours),
        owner,
    )
    return [dict(r) for r in rows]


async def is_buffer_referenced(id_: str, db) -> bool:
    row = await db.fetchrow(
        "SELECT 1 FROM temp_uploads WHERE id = $1 OR file_path = $1", id_
    )
    return row is not None
