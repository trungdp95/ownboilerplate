import {
  insertNotification, fetchActor,
  fetchNotifications, countNotifications, countUnread,
  markOneRead, markAllRead, deleteNotification,
} from '../models/notificationModel.js';
import { getIO } from '../../../core/socket/index.js';
import { isOnMessagesTab } from '../../../core/socket/presence.js';
import { sendPushToUser, buildPushPayload } from './fcmService.js';
import { isUserInteractionBlocked } from '../../../core/policies/userBlocking.js';

/**
 * Tạo thông báo in-app + emit real-time qua socket + gửi FCM push (nếu FCM đã init).
 * @param {object} opts - { skipPush?: boolean }
 */
export async function createNotification(userId, actorId, type, referenceId, content, opts = {}) {
  try {
    if (String(userId) === String(actorId)) return;
    // Không tạo thông báo giữa hai user có quan hệ chặn (một trong hai chiều).
    if (actorId && await isUserInteractionBlocked(userId, actorId)) return;

    const row   = await insertNotification(userId, actorId, type, referenceId, content);
    const actor = actorId ? await fetchActor(actorId) : null;

    const notification = { ...row, actor: actor || null };

    // Real-time delivery qua socket (nếu socket đã init)
    const io = getIO();
    if (io) {
      io.to(`user:${userId}`).emit('notification:new', notification);
    }

    // Tin nhắn: bỏ qua push nếu receiver đang mở tab "Tin nhắn" — họ đã thấy
    // ngay qua socket real-time, không cần thông báo đẩy nữa.
    const skipPush = type === 'message' && isOnMessagesTab(userId);
    if (!opts.skipPush && !skipPush) {
      const actorName  = actor?.full_name || 'Ai đó';
      const pushPayload = buildPushPayload(type, actorName, { body: content });
      sendPushToUser(userId, { ...pushPayload, data: { type, reference_id: referenceId || '' } })
        .catch(() => {});
    }
    return notification;
  } catch (err) {
    console.error('Create notification error:', err.message);
  }
}

export async function listNotifications(userId, page, limit) {
  const offset = (page - 1) * limit;
  const [notifications, total, unread] = await Promise.all([
    fetchNotifications(userId, limit, offset),
    countNotifications(userId),
    countUnread(userId),
  ]);
  return {
    notifications,
    unread_count: unread,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getUnreadCount(userId) {
  const unread = await countUnread(userId);
  return { unread_count: unread };
}

export async function markRead(id, userId) {
  const notification = await markOneRead(id, userId);
  if (!notification) return { status: 404, error: 'Notification not found.' };
  return { data: { notification } };
}

export async function markAllAsRead(userId) {
  await markAllRead(userId);
  return { message: 'All notifications marked as read.' };
}

export async function remove(id, userId) {
  const deleted = await deleteNotification(id, userId);
  if (!deleted) return { status: 404, error: 'Notification not found.' };
  return { data: { message: 'Notification deleted.' } };
}
