# Feature `notifications`

Port từ `frontend/src/features/notifications` (Next.js). In-app notifications với
optimistic read/delete, filter theo category, Socket.io realtime, FCM push tùy chọn.

## Backend contract (không đổi)

- `GET /notifications?page=1&limit=20`
- `GET /notifications/unread-count`
- `POST /notifications/:id/read`
- `POST /notifications/read-all`
- `DELETE /notifications/:id`
- `POST /devices` và `DELETE /devices`
- Socket event: `notification:new`

Khớp `backend/nodejs/src/features/notifications` + `backend/fastapi`.

```
features/notifications/
├── hooks/
│   ├── useNotifications.ts        # list + filter + optimistic mutate + socket
│   ├── useUnreadCount.ts          # badge count, tăng qua socket
│   ├── useFcmRegistration.ts      # đăng ký device token khi có
│   └── useFcmForegroundListener.ts
├── components/
│   ├── ui/
│   │   ├── NotificationFilterBar.tsx
│   │   ├── NotificationItem.tsx
│   │   └── NotificationList.tsx
│   ├── NotificationsPanel.tsx     # Container — màn hình danh sách thông báo
│   └── NotificationRuntime.tsx    # Mount 1 lần gần navigation root — FCM registration + listener
├── actions.ts
├── config.ts                      # Registry loại thông báo → category/route (policy-as-data)
└── types.ts
```

## Khác biệt bắt buộc so với bản Next.js

- **`core/api/socket.ts` (mới, dùng chung mọi feature)**: port từ web, nhưng `getToken`
  bất đồng bộ trong RN (`expo-secure-store` không có API sync) nên `getSocket()` trả về
  `Promise<Socket | null>` thay vì đồng bộ. Mọi hook gọi socket phải `await`/`.then()`.
  URL lấy từ `core/config/env.ts` (`EXPO_PUBLIC_SOCKET_URL`, fallback bỏ `/api` khỏi
  `API_BASE_URL`) thay `window.location.origin`.
- **`config.ts`**: `href: (item) => string` (URL Next.js) đổi thành
  `route: (item) => { name, params }` (React Navigation) — không có URL router trong RN.
- **`NotificationItem`/`NotificationList`**: dùng `Image`/`Pressable`/`FlatList` thay
  `<img>`/`<a>`/`<button>`; điều hướng qua callback `onNavigate({ name, params })` từ
  container thay vì `href` + native `<a>`.
- **`core/config/firebase.ts` (mới)**: web dùng Firebase Web SDK + service worker. RN cần
  `@react-native-firebase/{app,messaging}` + native config (`google-services.json`/
  `GoogleService-Info.plist`) — môi trường bóc tách này không cài native project được, nên
  file này `require()` module trong `try/catch` và **no-op an toàn khi thiếu** (đúng quy
  ước "FCM optional (no-op)" đã dùng ở `backend/fastapi`). In-app REST/Socket.io hoạt động
  bình thường dù không có push. Cài package + xoá try/catch khi có native project thật.
- **`useFcmForegroundListener`**: bản web tạo `new Notification(...)` (browser API, không
  tồn tại trong RN) — hook RN chỉ giữ subscription sống và forward payload qua callback
  `onForegroundMessage`; nối vào `shared/components/Toast` hoặc `expo-notifications` khi
  cần hiển thị.

## Pending — chưa port

- `NotificationsDemo.tsx` (route `/notifications/demo` không cần backend) — chỉ có ý nghĩa
  với Next.js routing, bỏ qua trong RN (không có route tương đương cho tới bước 7).
- Native Firebase setup (`google-services.json`, `GoogleService-Info.plist`, cấu hình
  `app.json`/`expo` plugin) — để sau khi có native project thật.
