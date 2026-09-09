/**
 * RBAC — role-based access control dựa trên claim `role` trong JWT.
 *
 * Đặt SAU `requireAuth` (cần `req.user.role`). So sánh không phân biệt hoa/thường.
 *
 *   import { requireRole } from '../../core/middleware/rbac.js';
 *   router.get('/admin/x', requireAuth, requireRole('ADMIN'), handler);
 *   router.post('/y', requireAuth, requireRole('ADMIN', 'MODERATOR'), handler);
 *
 * Danh sách role là quy ước của app (users.role). Core chỉ cung cấp cơ chế.
 */
export function requireRole(...roles) {
  const allowed = new Set(roles.map((r) => String(r).toUpperCase()));
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Chưa đăng nhập.' });
    const role = String(req.user.role ?? '').toUpperCase();
    if (!allowed.has(role)) return res.status(403).json({ error: 'Không đủ quyền.' });
    return next();
  };
}

export const ROLE_ADMIN = 'ADMIN';

/** Tiện ích: chỉ cho ADMIN theo claim role. */
export const requireAdminRole = requireRole(ROLE_ADMIN);
