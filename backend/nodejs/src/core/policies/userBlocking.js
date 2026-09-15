import pool from '../database/connection.js';

/** Cross-feature interaction policy backed by the generic user block table. */
export async function isUserInteractionBlocked(aId, bId) {
  if (!aId || !bId || Number(aId) === Number(bId)) return false;
  try {
    const result = await pool.query(
      `SELECT 1 FROM user_blocks
       WHERE (blocker_id = $1 AND blocked_id = $2)
          OR (blocker_id = $2 AND blocked_id = $1)
       LIMIT 1`,
      [Number(aId), Number(bId)]
    );
    return result.rows.length > 0;
  } catch (error) {
    console.error('[blocking] interaction check failed:', error.message);
    return false;
  }
}

export async function filterBlockedUsers(list, viewerId, getId = (item) => item.user_id ?? item.id) {
  if (!Array.isArray(list) || list.length === 0 || !viewerId) return list;
  const ids = [...new Set(list.map(getId).map(Number).filter(Number.isSafeInteger))];
  try {
    const result = await pool.query(
      `SELECT blocker_id, blocked_id FROM user_blocks
       WHERE (blocker_id = $1 AND blocked_id = ANY($2::int[]))
          OR (blocked_id = $1 AND blocker_id = ANY($2::int[]))`,
      [Number(viewerId), ids]
    );
    const blocked = new Set(result.rows.map((row) =>
      row.blocker_id === Number(viewerId) ? row.blocked_id : row.blocker_id
    ));
    return list.filter((item) => !blocked.has(Number(getId(item))));
  } catch (error) {
    console.error('[blocking] list filter failed:', error.message);
    return list;
  }
}
