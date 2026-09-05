import { registerSocketHandler } from '../../../core/socket/server.js';
import { markOnMessagesTab, markOffMessagesTab } from '../../../core/socket/presence.js';

// Feature-specific socket events — đăng ký qua registerSocketHandler() khi module
// này được import (side-effect trong src/index.js). Core không biết event của
// feature; feature tự móc vào connection lifecycle.
//
// messages:enter/leave: client báo đang mở tab "Tin nhắn" — dùng để bỏ qua FCM
// push khi tin nhắn mới tới lúc người nhận đã thấy ngay qua socket real-time
// (xem createNotification trong services/notificationService.js).

registerSocketHandler((io, socket) => {
  const uid = String(socket.userId);

  socket.on('messages:enter', () => markOnMessagesTab(uid, socket.id));
  socket.on('messages:leave', () => markOffMessagesTab(uid, socket.id));
});
