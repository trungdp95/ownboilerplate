import pool from '../../../core/database/connection.js';

// ── In-app notifications ─────────────────────────────────────────────────────

export async function insertNotification(userId, actorId, type, referenceId, content) {
  const r = await pool.query(
    `INSERT INTO notifications (user_id, actor_id, type, reference_id, content)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, user_id, actor_id, type, reference_id, content, created_at`,
    [userId, actorId, type, referenceId || null, content || null]
  );
  return r.rows[0];
}

export async function fetchActor(actorId) {
  const r = await pool.query(
    `SELECT up.full_name, up.avatar_url
     FROM user_profiles up WHERE up.user_id = $1`,
    [actorId]
  );
  return r.rows[0] ?? null;
}

export async function fetchNotifications(userId, limit, offset) {
  const r = await pool.query(
    `SELECT
       n.id, n.user_id, n.actor_id, n.type, n.reference_id, n.content, n.read_at, n.created_at,
       u.username,
       p.full_name, p.avatar_url
     FROM notifications n
     LEFT JOIN users u         ON u.id = n.actor_id
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE n.user_id = $1
     ORDER BY n.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return r.rows;
}

export async function countNotifications(userId) {
  const r = await pool.query(
    'SELECT COUNT(*) as total FROM notifications WHERE user_id = $1',
    [userId]
  );
  return parseInt(r.rows[0].total);
}

export async function countUnread(userId) {
  const r = await pool.query(
    'SELECT COUNT(*) as unread FROM notifications WHERE user_id = $1 AND read_at IS NULL',
    [userId]
  );
  return parseInt(r.rows[0].unread);
}

export async function markOneRead(id, userId) {
  const r = await pool.query(
    'UPDATE notifications SET read_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING *',
    [id, userId]
  );
  return r.rows[0] ?? null;
}

export async function markAllRead(userId) {
  await pool.query(
    'UPDATE notifications SET read_at = NOW() WHERE user_id = $1 AND read_at IS NULL',
    [userId]
  );
}

export async function deleteNotification(id, userId) {
  const r = await pool.query(
    'DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id',
    [id, userId]
  );
  return r.rows[0] ?? null;
}
