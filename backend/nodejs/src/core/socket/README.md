# Socket.io Infrastructure (core/socket)

Hạ tầng real-time của boilerplate — đặt trong `core/` vì là infrastructure
(tham chiếu `ARCHITECTURE.md`): feature layer dùng qua `getIO()` hoặc đăng ký
event qua `registerSocketHandler()`, core không biết gì về business logic.

```
core/socket/
├── index.js     # io singleton — setIO() khi khởi tạo, getIO() dùng mọi nơi
├── presence.js  # trạng thái online/offline (multi-tab + debounce) + messages-tab tracking
└── server.js    # initSocket(httpServer) + registerSocketHandler + JWT auth
```

## Khởi tạo (src/index.js)

```js
import { createServer } from 'http';
import { initSocket } from './core/socket/server.js';
import { setIO } from './core/socket/index.js';
import './features/notifications/socket.js'; // feature đăng ký socket events (side-effect)

const httpServer = createServer(app);
const io = initSocket(httpServer);
setIO(io);
// ... httpServer.listen(...) thay vì app.listen(...)
```

## Luồng hoạt động

1. **Connect**: client gửi JWT qua `auth.token` hoặc `query.token` → verify với
   `JWT_SECRET` (core/config/jwt.js) → gắn `socket.userId`.
2. **Presence**: join room `user:{userId}`; broadcast online cho room `watching:{userId}`;
   offline chỉ broadcast sau 30s debounce khi socket cuối cùng rời đi.
3. **Base events** (core):
   - `user:heartbeat` — refresh `lastActive` (client gửi mỗi 30s)
   - `user:watch_status` / `user:unwatch_status` — theo dõi trạng thái online của user khác
4. **Feature events**: mỗi feature đăng ký event riêng qua `registerSocketHandler`.

## Feature đăng ký socket events (không circular dependency)

```js
// features/{feature}/socket.js
import { registerSocketHandler } from '../../../core/socket/server.js';

registerSocketHandler((io, socket) => {
  const uid = String(socket.userId);
  socket.on('my:event', async (data) => {
    // business logic...
    io.to(`user:${data.receiverId}`).emit('my:event:delivered', payload);
  });
});
```

Import file này trong `src/index.js` để handler được đăng ký lúc khởi động.

## Emit từ service (không cần handler)

```js
import { getIO } from '../../../core/socket/index.js';
const io = getIO();
if (io) io.to(`user:${userId}`).emit('notification:new', notification);
```

## Presence helpers

```js
import { isOnMessagesTab, getPresence, markOnMessagesTab } from '../core/socket/presence.js';
isOnMessagesTab(userId);          // user có đang mở tab "Tin nhắn" không
getPresence(userId);              // { online, lastActive }
```

Ví dụ: `features/notifications/services/notificationService.js` emit `notification:new`
qua socket và bỏ qua FCM push khi `type === 'message'` && `isOnMessagesTab(userId)`.

## Redis adapter (multi-instance / PM2 cluster)

Set `REDIS_URL` → `initSocket` tự attach `@socket.io/redis-adapter` (ioredis).
Không set → in-memory (single instance).
