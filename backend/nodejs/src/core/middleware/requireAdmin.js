import pool from '../database/connection.js';
import { ROLE_ADMIN } from './rbac.js';

/**
 * requireAdmin — cho qua nếu user là admin theo **một trong hai**:
 *   1. claim `role === 'ADMIN'` trong JWT (chuẩn RBAC mới — xem rbac.js), hoặc
 *   2. `user_profiles.is_admin = TRUE` (tương thích ngược, cột thêm ở migration 010).
 * Phải đặt SAU requireAuth.
 *
 * Feature mới nên dùng `requireRole('ADMIN')` từ rbac.js. Middleware này giữ lại
 * cho các route đã tồn tại + môi trường chưa gắn role vào token.
 */
export async function requireAdmin(req, res, next) {
  try {
    if (String(req.user?.role ?? '').toUpperCase() === ROLE_ADMIN) return next();

    const result = await pool.query(
      `SELECT is_admin FROM user_profiles WHERE user_id = $1`, [req.user.id]
    );
    if (!result.rows[0]?.is_admin) return res.status(403).json({ error: 'Cần quyền Admin' });
    return next();
  } catch (e) {
    return next(e);
  }
}
