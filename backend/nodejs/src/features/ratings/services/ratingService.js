import { BadRequestError, ForbiddenError, NotFoundError } from '../../../shared/helpers/errors.js';
import { parsePaging, buildPageMeta } from '../../../shared/helpers/pagination.js';
import { isEntityTypeValid, entityExists, resolveEntityOwner } from '../../../shared/helpers/entityResolver.js';
import pool from '../../../core/database/connection.js';
import { emitDomainEvent } from '../../../core/events/domainEvents.js';
import * as model from '../models/ratingModel.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function resolveSubjectOwner(subjectType, subjectId) {
  if (subjectType === 'user') {
    return (await model.userExists(subjectId)) ? String(subjectId) : undefined;
  }
  if (isEntityTypeValid(subjectType)) {
    if (!(await entityExists(subjectType, subjectId, pool))) return undefined;
    return resolveEntityOwner(subjectType, subjectId, pool);
  }
  return null; // không đăng ký → không check tồn tại, không biết owner
}

function normalizeTags(tags) {
  if (tags == null) return [];
  if (!Array.isArray(tags)) throw new BadRequestError('tags phải là mảng chuỗi.');
  const clean = tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10);
  return [...new Set(clean)];
}

export async function submitRating(reviewerId, body) {
  const { subject_type, subject_id, rating, body: text, tags } = body ?? {};
  if (!subject_type || subject_id == null || String(subject_id).length === 0) {
    throw new BadRequestError('Thiếu subject_type hoặc subject_id.');
  }
  const score = Number(rating);
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    throw new BadRequestError('rating phải là số nguyên 1–5.');
  }
  if (text != null && String(text).length > 2000) {
    throw new BadRequestError('Nội dung tối đa 2000 ký tự.');
  }
  if (subject_type === 'user' && String(subject_id) === String(reviewerId)) {
    throw new BadRequestError('Không thể tự đánh giá chính mình.');
  }

  const owner = await resolveSubjectOwner(subject_type, subject_id);
  if (owner === undefined) throw new NotFoundError('Đối tượng đánh giá không tồn tại.');
  if (owner && String(owner) === String(reviewerId)) {
    throw new BadRequestError('Không thể tự đánh giá đối tượng của mình.');
  }

  const rated = await model.upsertRating(
    subject_type, subject_id, reviewerId, score, text, normalizeTags(tags),
  );

  void emitDomainEvent('audit.recorded', {
    actorId: reviewerId, action: rated.created ? 'rating.create' : 'rating.update',
    details: { entityType: subject_type, entityId: subject_id, meta: { rating_id: rated.id, rating: score } },
  });

  const notifyUserId = subject_type === 'user' ? subject_id : owner;
  if (notifyUserId && String(notifyUserId) !== String(reviewerId)) {
    void emitDomainEvent('notification.requested', {
      userId: notifyUserId, actorId: reviewerId, type: 'rating', referenceId: rated.id,
      content: `Bạn nhận được đánh giá ${score} sao.`,
    });
  }

  return { rating: rated };
}

export async function listRatings(query) {
  const { subject_type, subject_id } = query;
  if (!subject_type || !subject_id) {
    throw new BadRequestError('Cần subject_type và subject_id.');
  }
  const { page, limit, offset } = parsePaging(query);
  const [ratings, total] = await Promise.all([
    model.fetchRatings(subject_type, subject_id, limit, offset),
    model.countRatings(subject_type, subject_id),
  ]);
  return { ratings, pagination: buildPageMeta(total, page, limit) };
}

export async function getSummary(subjectType, subjectId) {
  const summary = await model.summarize(subjectType, subjectId);
  return { subject_type: subjectType, subject_id: String(subjectId), ...summary };
}

export async function removeRating(id, requesterId) {
  if (!UUID_RE.test(String(id))) throw new NotFoundError('Đánh giá không tồn tại.');
  const rating = await model.findRatingById(id);
  if (!rating) throw new NotFoundError('Đánh giá không tồn tại.');
  if (String(rating.reviewer_id) !== String(requesterId)) {
    throw new ForbiddenError('Bạn không có quyền xoá đánh giá này.');
  }
  await model.deleteRating(id);
  void emitDomainEvent('audit.recorded', {
    actorId: requesterId, action: 'rating.delete',
    details: { entityType: rating.subject_type, entityId: rating.subject_id, meta: { rating_id: id } },
  });
  return { message: 'Đã xoá đánh giá.' };
}
