import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { findTokensByUser, findAdminTokens, deleteDeadTokens } from '../models/deviceTokenModel.js';

let initialized = false;

function initFCM() {
  if (initialized || getApps().length > 0) { initialized = true; return; }
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!serviceAccount) {
    console.warn('⚠️  FCM: FIREBASE_SERVICE_ACCOUNT not set — push notifications disabled');
    return;
  }
  try {
    initializeApp({ credential: cert(JSON.parse(serviceAccount)) });
    initialized = true;
    console.log('✅ FCM initialized');
  } catch (err) {
    console.error('FCM init error:', err.message);
  }
}

initFCM();

function isDeadToken(error) {
  return error?.code === 'messaging/registration-token-not-registered' ||
         error?.code === 'messaging/invalid-registration-token';
}

// Web token: chỉ gửi `data` (không có top-level `notification`/`webpush.notification`).
// Nếu message có top-level `notification`, trình duyệt tự hiển thị system
// notification NGOÀI việc service worker cũng tự gọi showNotification()
// trong onBackgroundMessage — kết quả là 2 notification trùng nhau cho cùng 1
// sự kiện. Data-only buộc mọi hiển thị đi qua đúng 1 đường: SW's onBackgroundMessage.
// Native (Android/iOS) không qua compat SW này nên giữ nguyên `notification` để
// hệ điều hành tự hiển thị như bình thường.
function buildMessage(token, { title, body, data = {} }, platform) {
  const stringData = Object.fromEntries(
    Object.entries({ ...data, title, body }).map(([k, v]) => [k, String(v)])
  );
  return {
    token,
    ...(platform === 'web'
      ? { data: stringData }
      : {
          notification: { title, body },
          data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
          android: { priority: 'high' },
          apns: { payload: { aps: { sound: 'default' } } },
        }),
  };
}

// Token 'web' bị nhân bản theo origin: mỗi domain mà user từng mở app sẽ sinh ra
// 1 FCM token riêng, tất cả cùng gắn với user_id đó. Nếu gửi hết sẽ ra nhiều push
// trùng nhau cho cùng 1 sự kiện. Android/iOS không bị vấn đề này (1 token = 1 thiết
// bị vật lý thật) nên giữ nguyên toàn bộ, chỉ dedup riêng platform 'web' — theo
// user, giữ token có updated_at mới nhất (thiết bị/trình duyệt dùng gần đây nhất).
function dedupWebTokensByUser(tokenRows) {
  const latestWebByUser = new Map();
  const others = [];
  for (const row of tokenRows) {
    if (row.platform !== 'web') { others.push(row); continue; }
    const prev = latestWebByUser.get(row.user_id);
    if (!prev || new Date(row.updated_at) > new Date(prev.updated_at)) {
      latestWebByUser.set(row.user_id, row);
    }
  }
  return [...others, ...latestWebByUser.values()];
}

async function sendToTokenRows(tokenRows, payload) {
  if (!initialized || !tokenRows.length) {
    console.log('[FCM] Skip push - initialized:', initialized, 'tokenRows.length:', tokenRows.length);
    return;
  }
  try {
    console.log('[FCM] Sending push to', tokenRows.length, 'devices, payload:', payload);
    const messaging = getMessaging();
    const results = await Promise.allSettled(
      tokenRows.map(({ token, platform }) => messaging.send(buildMessage(token, payload, platform)))
    );

    const dead = [];
    results.forEach((r, i) => {
      if (r.status === 'rejected') {
        if (isDeadToken(r.reason)) dead.push(tokenRows[i].token);
        else console.error('FCM send error:', r.reason?.message);
      }
    });
    if (dead.length) {
      await deleteDeadTokens(dead);
      console.log('[FCM] Deleted', dead.length, 'dead tokens');
    }
  } catch (err) {
    console.error('FCM send error:', err.message);
  }
}

/** Gửi push tới tất cả devices của 1 user */
export async function sendPushToUser(userId, payload) {
  if (!initialized) return;
  const tokens = await findTokensByUser(userId);
  await sendToTokenRows(dedupWebTokensByUser(tokens), payload);
}

/** Gửi push tới tất cả devices của mọi admin (duyệt bài, report mới, ...) */
export async function sendPushToAdmins(payload) {
  if (!initialized) return;
  const tokens = await findAdminTokens();
  await sendToTokenRows(dedupWebTokensByUser(tokens), payload);
}

// Map notification type → title/body. TUỲ CHỈNH theo domain của bạn.
const PUSH_PAYLOAD_MAP = {
  follow:       { title: 'Người theo dõi mới', body: (actor) => `${actor} đã theo dõi bạn` },
  like:         { title: 'Lượt thích mới', body: (actor) => `${actor} đã thích BĐS của bạn` },
  comment:      { title: 'Bình luận mới', body: (actor) => `${actor} đã bình luận BĐS của bạn` },
  message:      { title: 'Tin nhắn mới', body: (actor) => `${actor} đã nhắn tin cho bạn` },
  inquiry:      { title: 'Liên hệ BĐS mới', body: (actor) => `${actor} muốn hỏi về BĐS của bạn` },
  appointment:  { title: 'Lịch hẹn mới', body: (actor, extra) => extra.body || `${actor} đặt lịch xem nhà` },
};

/** Map notification type → title/body (dùng cho thông báo user thường) */
export function buildPushPayload(type, actorName, extra = {}) {
  const entry = PUSH_PAYLOAD_MAP[type];
  if (!entry) return { title: 'Thông báo mới', body: extra.body || '' };
  return { title: entry.title, body: entry.body(actorName, extra) };
}
