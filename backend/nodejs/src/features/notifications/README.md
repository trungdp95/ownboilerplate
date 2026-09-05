# Notifications Feature (FCM Push + Socket real-time)

Luồng push notification đã được bóc từ app nguồn (QuetNha) sang boilerplate, theo
kiến trúc feature-based trong `ARCHITECTURE.md`.

## Luồng hoạt động

```
Client                          Backend
  │  POST /devices {token, platform}
  │──────────────────────────────▶  deviceTokenModel.upsertDeviceToken()
  │                                  (device_tokens table)
  │
  │  socket connect (JWT) ─────────▶  core/socket/server.js (join room user:{id})
  │
  │  ... sự kiện xảy ra (like, message, ...) ──▶ notificationService.createNotification()
  │                                                  ├─ insertNotification()      (in-app)
  │                                                  ├─ getIO().emit('notification:new')  (socket real-time)
  │                                                  └─ fcmService.sendPushToUser()  (FCM push)
  │
  │  GET /notifications?page&limit ◀─── listNotifications()
  │  GET /notifications/unread-count
  │  POST /notifications/:id/read / read-all
  │  DELETE /notifications/:id
```

## Cấu trúc

```
features/notifications/
├── controllers/
│   └── notificationController.js   # endpoints (devices + notifications)
├── models/
│   ├── deviceTokenModel.js         # device_tokens DB ops
│   └── notificationModel.js        # notifications DB ops
├── routes/
│   ├── deviceRoutes.js             # POST/GET/DELETE /devices
│   └── notificationRoutes.js       # GET/POST/DELETE /notifications
├── socket.js                       # đăng ký messages:enter/leave (bỏ push khi đang mở tab)
└── services/
    ├── fcmService.js               # FCM init + gửi push (user/admin) + buildPushPayload
    └── notificationService.js      # createNotification + list/read
```

## Endpoints

### Devices (FCM token registration) — cần auth
- `POST /devices` — `{ token, platform }` (`android` | `ios` | `web`). Token cũ của
  user khác bị xoá để tránh gửi nhầm push.
- `GET /devices` — danh sách thiết bị (token preview)
- `DELETE /devices` — `{ token }` — huỷ đăng ký

### Notifications — cần auth
- `GET /notifications?page=1&limit=20`
- `GET /notifications/unread-count`
- `POST /notifications/:id/read`
- `POST /notifications/read-all`
- `DELETE /notifications/:id`

## Socket events (feature này quản lý)
- `messages:enter` / `messages:leave` — client báo đang mở tab "Tin nhắn" → khi có
  `message`, `createNotification` **bỏ qua FCM push** nếu người nhận đang mở tab
  (đã thấy qua socket real-time). Đăng ký qua `core/socket/server.js#registerSocketHandler`.
- Nhận real-time: server emit `notification:new` tới room `user:{userId}`.

## Setup

1. **Migration**: chạy `database/migrations/010_create_device_tokens_table.sql`
   và `011_create_notifications_table.sql` (010 cũng thêm cột `is_admin` cho
   `user_profiles` — dùng cho `sendPushToAdmins`).
2. **Env**: set `FIREBASE_SERVICE_ACCOUNT` = JSON (stringify) của service account
   Firebase. Không set → push bị tắt (server vẫn chạy).
3. **Socket**: đã được init trong `src/index.js` (xem `core/socket/README.md`).
4. **Install**: `npm install` (thêm `firebase-admin`, `socket.io`, `ioredis`).

## Dùng từ feature khác

```js
import { createNotification } from '../notifications/services/notificationService.js';
import { sendPushToAdmins } from '../notifications/services/fcmService.js';

// In-app + socket real-time + push cho 1 user
await createNotification(userId, actorId, 'like', propertyId, 'Nội dung');

// Push tới toàn bộ admin (chỉ khi FCM đã init)
await sendPushToAdmins({ title: 'Cảnh báo', body: '...' });
```

## Tuỳ chỉnh

- **`PUSH_PAYLOAD_MAP`** trong `services/fcmService.js`: map notification type → title/body.
- **Web vs Native**: token `platform === 'web'` chỉ gửi data-only (service worker tự
  hiển thị), native giữ nguyên top-level `notification` — đừng đổi nếu có web app.
- **Dedup web tokens**: mỗi domain sinh 1 token riêng → chỉ gửi token `updated_at`
  mới nhất cho mỗi user để tránh push trùng.
