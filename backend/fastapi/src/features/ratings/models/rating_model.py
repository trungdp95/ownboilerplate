"""Rating model — DB ops thuần (asyncpg). Mirror ratingModel.js."""

from typing import Dict, List, Optional


async def user_exists(user_id: int, db) -> bool:
    row = await db.fetchrow("SELECT 1 FROM users WHERE id = $1 AND deleted_at IS NULL", user_id)
    return row is not None


async def upsert_rating(
    subject_type: str,
    subject_id: str,
    reviewer_id: int,
    rating: int,
    body: Optional[str],
    tags: List[str],
    db,
) -> Dict:
    row = await db.fetchrow(
        """
        INSERT INTO ratings (subject_type, subject_id, reviewer_id, rating, body, tags)
        VALUES ($1, $2, $3, $4, $5, $6::text[])
        ON CONFLICT (subject_type, subject_id, reviewer_id)
        DO UPDATE SET rating = EXCLUDED.rating, body = EXCLUDED.body,
                      tags = EXCLUDED.tags, updated_at = now()
        RETURNING id, subject_type, subject_id, reviewer_id, rating, body, tags,
                  created_at, updated_at, (xmax = 0) AS created
        """,
        subject_type,
        str(subject_id),
        reviewer_id,
        rating,
        body,
        tags or [],
    )
    return dict(row)


async def fetch_ratings(
    subject_type: str, subject_id: str, limit: int, offset: int, db
) -> List[Dict]:
    rows = await db.fetch(
        """
        SELECT r.id, r.subject_type, r.subject_id, r.reviewer_id, r.rating, r.body, r.tags,
               r.created_at, r.updated_at,
               rp.full_name AS reviewer_name, rp.avatar_url AS reviewer_avatar
        FROM ratings r
        LEFT JOIN user_profiles rp ON rp.user_id = r.reviewer_id
        WHERE r.subject_type = $1 AND r.subject_id = $2
        ORDER BY r.created_at DESC
        LIMIT $3 OFFSET $4
        """,
        subject_type,
        str(subject_id),
        limit,
        offset,
    )
    return [dict(r) for r in rows]


async def count_ratings(subject_type: str, subject_id: str, db) -> int:
    row = await db.fetchrow(
        "SELECT COUNT(*)::int AS total FROM ratings WHERE subject_type = $1 AND subject_id = $2",
        subject_type,
        str(subject_id),
    )
    return row["total"]


async def summarize(subject_type: str, subject_id: str, db) -> Dict:
    row = await db.fetchrow(
        """
        SELECT
          COUNT(*)::int AS count,
          COALESCE(ROUND(AVG(rating), 2), 0)::float AS average,
          COUNT(*) FILTER (WHERE rating = 1)::int AS s1,
          COUNT(*) FILTER (WHERE rating = 2)::int AS s2,
          COUNT(*) FILTER (WHERE rating = 3)::int AS s3,
          COUNT(*) FILTER (WHERE rating = 4)::int AS s4,
          COUNT(*) FILTER (WHERE rating = 5)::int AS s5
        FROM ratings WHERE subject_type = $1 AND subject_id = $2
        """,
        subject_type,
        str(subject_id),
    )
    return {
        "average": row["average"],
        "count": row["count"],
        "distribution": {1: row["s1"], 2: row["s2"], 3: row["s3"], 4: row["s4"], 5: row["s5"]},
    }


async def find_rating_by_id(rating_id: str, db) -> Optional[Dict]:
    row = await db.fetchrow(
        "SELECT id, subject_type, subject_id, reviewer_id FROM ratings WHERE id = $1", rating_id
    )
    return dict(row) if row else None


async def delete_rating(rating_id: str, db) -> None:
    await db.execute("DELETE FROM ratings WHERE id = $1", rating_id)
