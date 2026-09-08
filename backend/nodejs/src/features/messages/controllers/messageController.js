import { getIO } from '../../../core/socket/index.js';
import * as service from '../services/messageService.js';

export async function listConversations(req, res, next) {
  try { return res.json(await service.listConversations(req.user.id, req.query)); }
  catch (error) { return next(error); }
}

export async function getThread(req, res, next) {
  try {
    const thread = await service.getThread(req.user.id, req.params.userId, req.query);
    if (thread.read_message_ids.length) {
      getIO()?.to(`user:${req.params.userId}`).emit('messages:read', {
        conversation_id: thread.conversation_id,
        reader_id: String(req.user.id),
        message_ids: thread.read_message_ids,
      });
    }
    return res.json(thread);
  } catch (error) { return next(error); }
}

export async function sendMessage(req, res, next) {
  try {
    const result = await service.sendMessage(req.user.id, req.params.userId, req.body.content);
    const payload = { ...result.message, receiver_id: String(result.receiver_id) };
    const io = getIO();
    io?.to(`user:${result.receiver_id}`).emit('message:new', payload);
    io?.to(`user:${req.user.id}`).emit('message:sent', payload);
    return res.status(201).json({ message: payload });
  } catch (error) { return next(error); }
}

export async function deleteMessage(req, res, next) {
  try {
    const rows = await service.removeMessages(req.user.id, [req.params.messageId]);
    if (!rows.length) return res.status(404).json({ error: 'Message not found or not owned by you.' });
    getIO()?.to(`user:${req.user.id}`).emit('messages:deleted', { message_ids: rows.map((row) => row.id) });
    return res.json({ deleted: rows.length });
  } catch (error) { return next(error); }
}

export async function deleteMessages(req, res, next) {
  try {
    const rows = await service.removeMessages(req.user.id, req.body.ids);
    getIO()?.to(`user:${req.user.id}`).emit('messages:deleted', { message_ids: rows.map((row) => row.id) });
    return res.json({ deleted: rows.length });
  } catch (error) { return next(error); }
}
