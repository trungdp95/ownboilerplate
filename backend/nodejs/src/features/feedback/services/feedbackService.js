import { BadRequestError, NotFoundError } from '../../../shared/helpers/errors.js';
import { parsePaging, buildPageMeta } from '../../../shared/helpers/pagination.js';
import { FEEDBACK_TYPES, isValidType, isValidStatus } from '../../../core/config/feedback.js';
import { emitDomainEvent } from '../../../core/events/domainEvents.js';
import * as model from '../models/feedbackModel.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function submitFeedback(userId, body) {
  const { type = 'suggestion', content, image_url } = body ?? {};
  if (!isValidType(type)) {
    throw new BadRequestError(`Loại không hợp lệ. Chọn: ${FEEDBACK_TYPES.join(', ')}`);
  }
  const text = typeof content === 'string' ? content.trim() : '';
  if (!text) throw new BadRequestError('Nội dung không được để trống.');
  if (text.length > 2000) throw new BadRequestError('Nội dung tối đa 2000 ký tự.');
  if (image_url != null && String(image_url).length > 1000) {
    throw new BadRequestError('image_url không hợp lệ.');
  }

  const feedback = await model.insertFeedback(userId, type, text, image_url || null);
  void emitDomainEvent('audit.recorded', {
    actorId: userId, action: 'feedback.create',
    details: { entityType: 'feedback', entityId: feedback.id, meta: { type } },
  });
  return { id: feedback.id };
}

export async function listFeedback(query) {
  const { page, limit, offset } = parsePaging(query, { maxLimit: 200, defaultLimit: 50 });
  const filters = {
    status: isValidStatus(query.status) ? query.status : null,
    type: isValidType(query.type) ? query.type : null,
  };
  const [feedback, total] = await Promise.all([
    model.fetchFeedback(filters, limit, offset),
    model.countFeedback(filters),
  ]);
  return { feedback, pagination: buildPageMeta(total, page, limit) };
}

export async function listOwnFeedback(userId, query) {
  const { page, limit, offset } = parsePaging(query);
  const [feedback, total] = await Promise.all([
    model.fetchOwnFeedback(userId, limit, offset),
    model.countOwnFeedback(userId),
  ]);
  return { feedback, pagination: buildPageMeta(total, page, limit) };
}

export async function reviewFeedback(id, adminId, body) {
  if (!UUID_RE.test(String(id))) throw new NotFoundError('Không tìm thấy góp ý.');
  const { status, admin_note } = body ?? {};
  if (status != null && !isValidStatus(status)) {
    throw new BadRequestError('Status không hợp lệ.');
  }
  if (status == null && admin_note == null) {
    throw new BadRequestError('Không có gì để cập nhật.');
  }
  const feedback = await model.updateFeedback(id, status ?? null, admin_note ?? null);
  if (!feedback) throw new NotFoundError('Không tìm thấy góp ý.');
  void emitDomainEvent('audit.recorded', {
    actorId: adminId, action: 'feedback.update',
    details: { entityType: 'feedback', entityId: id, meta: { status: feedback.status } },
  });
  return { feedback };
}
