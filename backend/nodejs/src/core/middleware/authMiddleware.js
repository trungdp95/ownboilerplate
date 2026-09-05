import jwt from 'jsonwebtoken';
import { isAccessTokenRevoked } from '../../features/auth/models/accessTokenModel.js';
import { JWT_SECRET } from '../config/jwt.js';

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is not set. Server cannot start without it.');
}

/**
 * Kiểm tra access token có nằm trong blacklist (đã bị thu hồi khi logout)
 * hay không. Token cũ (phát hành trước khi có jti) → bỏ qua check.
 * DB lỗi → fail open (log + cho qua) để một sự cố DB không làm sập toàn bộ
 * API; lớp bảo vệ chính của session vẫn là refresh token rotation.
 */
async function isTokenBlacklisted(payload) {
  if (!payload?.jti) return false;
  try {
    return await isAccessTokenRevoked(payload.jti);
  } catch (err) {
    console.error('[auth] blacklist check failed:', err.message);
    return false;
  }
}

export async function requireAuth(req, res, next) {
  const header = req.headers['authorization'];
  const token  = header?.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Chưa đăng nhập.' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (await isTokenBlacklisted(payload)) {
      return res.status(401).json({ error: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.' });
    }
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.' });
  }
}

/** Sets req.user if a valid token is present, otherwise silently continues. */
export async function optionalAuth(req, res, next) {
  const header = req.headers['authorization'];
  const token  = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (!(await isTokenBlacklisted(payload))) req.user = payload;
    } catch { /* ignore */ }
  }
  next();
}
