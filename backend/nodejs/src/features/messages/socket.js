import { registerSocketHandler } from '../../core/socket/server.js';
import { findConversation } from './models/messageModel.js';

registerSocketHandler((io, socket) => {
  socket.on('message:typing', async (payload = {}) => {
    const receiverId = Number(payload.receiver_id);
    if (!Number.isSafeInteger(receiverId) || receiverId < 1 || receiverId === Number(socket.userId)) return;
    if (!(await findConversation(socket.userId, receiverId))) return;
    io.to(`user:${receiverId}`).emit('message:typing', {
      sender_id: String(socket.userId),
      conversation_id: payload.conversation_id ? String(payload.conversation_id) : null,
      typing: payload.typing === true,
    });
  });
});
