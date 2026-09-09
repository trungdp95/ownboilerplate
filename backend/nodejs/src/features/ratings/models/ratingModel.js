import pool from '../../../core/database/connection.js';

export async function userExists(id) {
  const result = await pool.query('SELECT 1 FROM users WHERE id = $1 AND deleted_at IS NULL', [id]);
  return result.rows.length > 0;
}

export async function upsertRating(subjectType, subjectId, reviewerId, rating, body, tags) {
  const result = await pool.query(
    `INSERT INTO ratings (subject_type, subject_id, reviewer_id, rating, body, tags)
     VALUES ($1, $2, $3, $4, $5, $6::text[])
     ON CONFLICT (subject_type, subject_id, reviewer_id)
     DO UPDATE SET rating = EXCLUDED.rating, body = EXCLUDED.body,
                   tags = EXCLUDED.tags, updated_at = now()
     RETURNING id, subject_type, subject_id, reviewer_id, rating, body, tags,
               created_at, updated_at,
               (xmax = 0) AS created`,
    [subjectType, String(subjectId), reviewerId, rating, body ?? null, tags ?? []]
  );
  return result.rows[0];
}

export async function fetchRatings(subjectType, subjectId, limit, offset) {
  const result = await pool.query(
    `SELECT r.id, r.subject_type, r.subject_id, r.reviewer_id, r.rating, r.body, r.tags,
            r.created_at, r.updated_at,
            rp.full_name AS reviewer_name, rp.avatar_url AS reviewer_avatar
     FROM ratings r
     LEFT JOIN user_profiles rp ON rp.user_id = r.reviewer_id
     WHERE r.subject_type = $1 AND r.subject_id = $2
     ORDER BY r.created_at DESC
     LIMIT $3 OFFSET $4`,
    [subjectType, String(subjectId), limit, offset]
  );
  return result.rows;
}

export async function countRatings(subjectType, subjectId) {
  const result = await pool.query(
    `SELECT COUNT(*)::integer AS total FROM ratings WHERE subject_type = $1 AND subject_id = $2`,
    [subjectType, String(subjectId)]
  );
  return result.rows[0].total;
}

export async function summarize(subjectType, subjectId) {
  const result = await pool.query(
    `SELECT
       COUNT(*)::integer AS count,
       COALESCE(ROUND(AVG(rating), 2), 0)::float AS average,
       COUNT(*) FILTER (WHERE rating = 1)::integer AS s1,
       COUNT(*) FILTER (WHERE rating = 2)::integer AS s2,
       COUNT(*) FILTER (WHERE rating = 3)::integer AS s3,
       COUNT(*) FILTER (WHERE rating = 4)::integer AS s4,
       COUNT(*) FILTER (WHERE rating = 5)::integer AS s5
     FROM ratings WHERE subject_type = $1 AND subject_id = $2`,
    [subjectType, String(subjectId)]
  );
  const row = result.rows[0];
  return {
    average: row.average,
    count: row.count,
    distribution: { 1: row.s1, 2: row.s2, 3: row.s3, 4: row.s4, 5: row.s5 },
  };
}

export async function findRatingById(id) {
  const result = await pool.query(
    `SELECT id, subject_type, subject_id, reviewer_id FROM ratings WHERE id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}

export async function deleteRating(id) {
  await pool.query('DELETE FROM ratings WHERE id = $1', [id]);
}
