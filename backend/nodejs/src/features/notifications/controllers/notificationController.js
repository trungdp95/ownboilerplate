import { upsertDeviceToken, deleteDeviceToken, listDeviceTokens } from '../models/deviceTokenModel.js';
import {
  listNotifications, getUnreadCount,
  markRead, markAllAsRead, remove,
} from '../services/notificationService.js';

const VALID_PLATFORMS = ['android', 'ios', 'web'];

// ── Device tokens ─────────────────────────────────────────────────────────────

export async function registerDevice(req, res, next) {
  const { token, platform = 'android' } = req.body;
  if (typeof token !== 'string' || !token.trim()) {
    return res.status(400).json({ error: 'Thiếu token.' });
  }
  if (typeof platform !== 'string' || !VALID_PLATFORMS.includes(platform)) {
    return res.status(400).json({ error: `platform phải là: ${VALID_PLATFORMS.join(', ')}` });
  }

  try {
    await upsertDeviceToken(req.user.id, token.trim(), platform);
    return res.status(201).json({ message: 'Đã đăng ký thiết bị.' });
  } catch (err) {
    console.error('Register device error:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ.' });
  }
}

export async function listDevices(req, res, next) {
  try {
    const devices = await listDeviceTokens(req.user.id);
    return res.json({ devices });
  } catch (err) {
    console.error('List devices error:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ.' });
  }
}

export async function unregisterDevice(req, res, next) {
  const { token } = req.body;
  if (typeof token !== 'string' || !token.trim()) {
    return res.status(400).json({ error: 'Thiếu token.' });
  }

  try {
    await deleteDeviceToken(req.user.id, token);
    return res.json({ message: 'Đã huỷ đăng ký thiết bị.' });
  } catch (err) {
    console.error('Unregister device error:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ.' });
  }
}

// ── Notifications ─────────────────────────────────────────────────────────────

export async function getNotifications(req, res, next) {
  const page  = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 50);
  try {
    const data = await listNotifications(req.user.id, page, limit);
    return res.json(data);
  } catch (err) { next(err); }
}

export async function getUnread(req, res, next) {
  try {
    const data = await getUnreadCount(req.user.id);
    return res.json(data);
  } catch (err) { next(err); }
}

export async function readNotification(req, res, next) {
  try {
    const result = await markRead(req.params.id, req.user.id);
    if (result.status) return res.status(result.status).json({ error: result.error });
    return res.json(result.data);
  } catch (err) { next(err); }
}

export async function readAllNotifications(req, res, next) {
  try {
    const data = await markAllAsRead(req.user.id);
    return res.json(data);
  } catch (err) { next(err); }
}

export async function removeNotification(req, res, next) {
  try {
    const result = await remove(req.params.id, req.user.id);
    if (result.status) return res.status(result.status).json({ error: result.error });
    return res.json(result.data);
  } catch (err) { next(err); }
}
