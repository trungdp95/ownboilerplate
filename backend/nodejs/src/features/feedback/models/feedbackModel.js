import pool from '../../../core/database/connection.js';

export async function insertFeedback(userId, type, content, imageUrl) {
  const result = await pool.query(
    `INSERT INTO feedback (user_id, type, content, image_url)
     VALUES ($1, $2, $3, $4)
     RETURNING id, type, content, image_url, status, created_at`,
    [userId ?? null, type, content, imageUrl ?? null]
  );
  return result.rows[0];
}

export async function fetchFeedback({ status, type }, limit, offset) {
  const params = [];
  const conditions = [];
  if (status) { params.push(status); conditions.push(`f.status = $${params.length}`); }
  if (type) { params.push(type); conditions.push(`f.type = $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await pool.query(
    `SELECT f.id, f.user_id, f.type, f.content, f.image_url, f.status, f.admin_note,
            f.created_at, f.updated_at,
            u.username, p.full_name
     FROM feedback f
     LEFT JOIN users u ON u.id = f.user_id
     LEFT JOIN user_profiles p ON p.user_id = f.user_id
     ${where}
     ORDER BY f.created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );
  return result.rows;
}

export async function countFeedback({ status, type }) {
  const params = [];
  const conditions = [];
  if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
  if (type) { params.push(type); conditions.push(`type = $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(`SELECT COUNT(*)::integer AS total FROM feedback ${where}`, params);
  return result.rows[0].total;
}

export async function fetchOwnFeedback(userId, limit, offset) {
  const result = await pool.query(
    `SELECT id, type, content, image_url, status, admin_note, created_at, updated_at
     FROM feedback WHERE user_id = $1
     ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return result.rows;
}

export async function countOwnFeedback(userId) {
  const result = await pool.query(
    'SELECT COUNT(*)::integer AS total FROM feedback WHERE user_id = $1',
    [userId]
  );
  return result.rows[0].total;
}

export async function updateFeedback(id, status, adminNote) {
  const result = await pool.query(
    `UPDATE feedback SET
       status = COALESCE($1, status),
       admin_note = COALESCE($2, admin_note),
       updated_at = now()
     WHERE id = $3
     RETURNING id, user_id, type, content, image_url, status, admin_note, created_at, updated_at`,
    [status ?? null, adminNote ?? null, id]
  );
  return result.rows[0] ?? null;
}
