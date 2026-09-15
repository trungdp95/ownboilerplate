import { BadRequestError, ForbiddenError, NotFoundError } from '../../../shared/helpers/errors.js';
import { emitDomainEvent } from '../../../core/events/domainEvents.js';
import { isUserInteractionBlocked } from '../../../core/policies/userBlocking.js';
import * as model from '../models/messageModel.js';

function positiveInt(value, fallback, max) {
  const parsed = Number.parseInt(value ?? fallback, 10);
  if (!Number.isInteger(parsed) || parsed < 1) throw new BadRequestError('Invalid pagination value.');
  return Math.min(parsed, max);
}

function parseUserId(value) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) throw new BadRequestError('Invalid user id.');
  return parsed;
}

export async function listConversations(currentUserId, query) {
  const page = positiveInt(query.page, 1, 1_000_000);
  const limit = positiveInt(query.limit, 20, 100);
  const [conversations, total] = await Promise.all([
    model.fetchConversations(currentUserId, limit, (page - 1) * limit),
    model.countConversations(currentUserId),
  ]);
  return { conversations, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function getThread(currentUserId, rawOtherId, query) {
  const otherId = parseUserId(rawOtherId);
  if (Number(currentUserId) === otherId) throw new BadRequestError('Cannot message yourself.');
  if (!(await model.findActiveUser(otherId))) throw new NotFoundError('User not found.');
  const page = positiveInt(query.page, 1, 1_000_000);
  const limit = positiveInt(query.limit, 50, 100);
  const conversation = await model.findConversation(currentUserId, otherId);
  if (!conversation) {
    return { conversation_id: null, messages: [], read_message_ids: [], pagination: { page, limit, total: 0, pages: 0 } };
  }
  const readRows = await model.markMessagesRead(conversation.id, currentUserId);
  const [messages, total] = await Promise.all([
    model.fetchMessages(conversation.id, limit, (page - 1) * limit),
    model.countMessages(conversation.id),
  ]);
  return {
    conversation_id: conversation.id,
    messages: messages.reverse(),
    read_message_ids: readRows.map((row) => row.id),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function sendMessage(currentUserId, rawReceiverId, rawContent) {
  const receiverId = parseUserId(rawReceiverId);
  if (Number(currentUserId) === receiverId) throw new BadRequestError('Cannot message yourself.');
  if (!(await model.findActiveUser(receiverId))) throw new NotFoundError('User not found.');
  if (await isUserInteractionBlocked(currentUserId, receiverId)) {
    throw new ForbiddenError('You cannot message this user.');
  }
  if (typeof rawContent !== 'string') throw new BadRequestError('Message content is required.');
  const content = rawContent.trim();
  if (!content || content.length > 2000) throw new BadRequestError('Message must contain 1–2000 characters.');
  const message = await model.createMessage(currentUserId, receiverId, content);
  await emitDomainEvent('notification.requested', {
    userId: receiverId, actorId: currentUserId, type: 'message',
    referenceId: message.conversation_id, content: content.slice(0, 160),
  });
  return { message, receiver_id: receiverId };
}

export async function removeMessages(currentUserId, rawIds) {
  if (!Array.isArray(rawIds) || rawIds.length < 1 || rawIds.length > 100) {
    throw new BadRequestError('ids must contain 1–100 message ids.');
  }
  const ids = [...new Set(rawIds.map(String))];
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (ids.some((id) => !uuid.test(id))) throw new BadRequestError('Invalid message id.');
  return model.deleteOwnedMessages(ids, currentUserId);
}
