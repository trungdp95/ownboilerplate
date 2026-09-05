import pool from '../database/connection.js';

/**
 * checkBanned — chặn mọi request từ tài khoản BANNED (users.status = 'BANNED').
 * An toàn khi gắn global (app.use('/api', checkBanned)): chỉ query khi req.user
 * đã có (tức request đi qua requireAuth), /auth không bị ảnh hưởng.
 */
export async function checkBanned(req, res, next) {
  if (!req.user?.id) return next();
  try {
    const r = await pool.query('SELECT status FROM users WHERE id = $1', [req.user.id]);
    if (r.rows[0]?.status === 'BANNED') {
      return res.status(403).json({ error: 'Tài khoản của bạn đã bị khoá. Vui lòng liên hệ hỗ trợ.' });
    }
    next();
  } catch (err) {
    next(err);
  }
}
