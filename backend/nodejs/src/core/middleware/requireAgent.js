import pool from '../database/connection.js';

/**
 * requireAgent — chỉ cho user có account_type ∈ {agent, owner}.
 * Phải đặt SAU requireAuth. Gắn req.accountType để handler/service dùng tiếp.
 */
export async function requireAgent(req, res, next) {
  try {
    const r = await pool.query(
      `SELECT account_type FROM user_profiles WHERE user_id = $1`,
      [req.user.id]
    );
    const type = r.rows[0]?.account_type;
    if (!['agent', 'owner'].includes(type)) {
      return res.status(403).json({ error: 'Chỉ dành cho môi giới/chủ nhà' });
    }
    req.accountType = type;
    next();
  } catch (err) {
    console.error('requireAgent error:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ.' });
  }
}
