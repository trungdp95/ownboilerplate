import pool from '../../../core/database/connection.js';

export async function findActiveUser(userId) {
  const result = await pool.query(
    `SELECT id FROM users WHERE id = $1 AND deleted_at IS NULL AND status = 'ACTIVE'`,
    [userId]
  );
  return result.rows[0] ?? null;
}

export async function insertBlock(blockerId, blockedId) {
  await pool.query(
    `INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2)
     ON CONFLICT (blocker_id, blocked_id) DO NOTHING`,
    [blockerId, blockedId]
  );
}

export async function deleteBlock(blockerId, blockedId) {
  const result = await pool.query(
    'DELETE FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2',
    [blockerId, blockedId]
  );
  return result.rowCount;
}

export async function fetchBlocks(blockerId, limit, offset) {
  const result = await pool.query(
    `SELECT u.id, up.full_name, up.avatar_url, ub.created_at AS blocked_at
     FROM user_blocks ub
     JOIN users u ON u.id = ub.blocked_id
     LEFT JOIN user_profiles up ON up.user_id = ub.blocked_id
     WHERE ub.blocker_id = $1
     ORDER BY ub.created_at DESC
     LIMIT $2 OFFSET $3`,
    [blockerId, limit, offset]
  );
  return result.rows;
}

export async function countBlocks(blockerId) {
  const result = await pool.query(
    'SELECT COUNT(*)::integer AS total FROM user_blocks WHERE blocker_id = $1',
    [blockerId]
  );
  return result.rows[0].total;
}

/** { you_blocked_them, they_blocked_you } — 1 query, cả hai chiều. */
export async function blockStatus(viewerId, otherId) {
  const result = await pool.query(
    `SELECT
       bool_or(blocker_id = $1 AND blocked_id = $2) AS you_blocked_them,
       bool_or(blocker_id = $2 AND blocked_id = $1) AS they_blocked_you
     FROM user_blocks
     WHERE (blocker_id = $1 AND blocked_id = $2)
        OR (blocker_id = $2 AND blocked_id = $1)`,
    [viewerId, otherId]
  );
  const row = result.rows[0] ?? {};
  return {
    you_blocked_them: row.you_blocked_them === true,
    they_blocked_you: row.they_blocked_you === true,
  };
}

/** True nếu a chặn b HOẶC b chặn a. */
export async function existsEitherWay(aId, bId) {
  const result = await pool.query(
    `SELECT 1 FROM user_blocks
     WHERE (blocker_id = $1 AND blocked_id = $2)
        OR (blocker_id = $2 AND blocked_id = $1)
     LIMIT 1`,
    [aId, bId]
  );
  return result.rows.length > 0;
}

/** Lọc ra các id mà viewer có quan hệ block (một trong hai chiều). */
export async function blockedIdsAmong(viewerId, otherIds) {
  if (!otherIds.length) return new Set();
  const result = await pool.query(
    `SELECT blocker_id, blocked_id FROM user_blocks
     WHERE (blocker_id = $1 AND blocked_id = ANY($2::int[]))
        OR (blocked_id = $1 AND blocker_id = ANY($2::int[]))`,
    [viewerId, otherIds]
  );
  const blocked = new Set();
  for (const row of result.rows) {
    blocked.add(row.blocker_id === viewerId ? row.blocked_id : row.blocker_id);
  }
  return blocked;
}
