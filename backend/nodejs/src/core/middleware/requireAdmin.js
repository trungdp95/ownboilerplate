import pool from '../database/connection.js';

/**
 * requireAdmin — chỉ cho user có is_admin = TRUE trong user_profiles.
 * Phải đặt SAU requireAuth (cần req.user.id). Cột is_admin được thêm trong
 * migration 010_create_device_tokens_table.sql.
 */
export async function requireAdmin(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT is_admin FROM user_profiles WHERE user_id = $1`, [req.user.id]
    );
    if (!result.rows[0]?.is_admin) return res.status(403).json({ error: 'Cần quyền Admin' });
    next();
  } catch (e) {
    next(e);
  }
}
