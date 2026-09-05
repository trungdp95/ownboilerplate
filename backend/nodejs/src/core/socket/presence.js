// ── Presence tracking ────────────────────────────────────────────────────────
// Trạng thái online/offline theo user (hỗ trợ nhiều tab/device) + tracking
// user đang mở tab "Tin nhắn" (để feature notifications bỏ qua push khi người
// nhận đã thấy tin nhắn qua socket real-time). Đây là state infra — feature
// layer chỉ gọi các hàm export ở đây, không tự quản lý state.

const OFFLINE_DEBOUNCE_MS = 30_000;

/**
 * onlineUsers: Map<userId, { sockets: Set<socketId>, timer: Timeout|null, lastActive: Date }>
 * Hỗ trợ nhiều tab/device per user + debounce trước khi broadcast offline (cho
 * phép F5 / mất mạng tạm thời reconnect mà không nhấp nháy trạng thái).
 */
const onlineUsers = new Map();

/** Tracks user nào đang có tab "Tin nhắn" mở (any socket/tab) */
const messagesTabUsers = new Map(); // userId -> Set<socketId>

export function markOnline(uid, socketId) {
  uid = String(uid);
  if (onlineUsers.has(uid)) {
    const entry = onlineUsers.get(uid);
    if (entry.timer) { clearTimeout(entry.timer); entry.timer = null; } // huỷ pending offline
    entry.sockets.add(socketId);
    entry.lastActive = new Date();
  } else {
    onlineUsers.set(uid, { sockets: new Set([socketId]), timer: null, lastActive: new Date() });
  }
}

/** Gọi khi 1 socket disconnect. `onOffline(uid, lastActive)` được gọi sau debounce
 *  khi đây là socket cuối cùng của user (không còn tab/device nào khác). */
export function markOffline(uid, socketId, onOffline) {
  uid = String(uid);
  const entry = onlineUsers.get(uid);
  if (!entry) return;
  entry.sockets.delete(socketId);
  if (entry.sockets.size > 0) return; // user vẫn còn tab/device khác → không offline

  const lastActive = entry.lastActive;
  entry.timer = setTimeout(() => {
    onlineUsers.delete(uid);
    onOffline?.(uid, lastActive);
  }, OFFLINE_DEBOUNCE_MS);
}

export function isOnline(uid) {
  const entry = onlineUsers.get(String(uid));
  return !!entry && entry.sockets.size > 0 && !entry.timer;
}

export function getPresence(uid) {
  const entry = onlineUsers.get(String(uid));
  return {
    online: isOnline(uid),
    lastActive: entry?.lastActive?.toISOString() ?? null,
  };
}

// ── Messages tab tracking ────────────────────────────────────────────────────

export function markOnMessagesTab(uid, socketId) {
  uid = String(uid);
  if (!messagesTabUsers.has(uid)) messagesTabUsers.set(uid, new Set());
  messagesTabUsers.get(uid).add(socketId);
}

export function markOffMessagesTab(uid, socketId) {
  uid = String(uid);
  const set = messagesTabUsers.get(uid);
  if (!set) return;
  set.delete(socketId);
  if (set.size === 0) messagesTabUsers.delete(uid);
}

export function isOnMessagesTab(uid) {
  const set = messagesTabUsers.get(String(uid));
  return !!set && set.size > 0;
}
