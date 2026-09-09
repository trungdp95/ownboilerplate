import { BadRequestError } from '../../../shared/helpers/errors.js';
import { parsePaging, buildPageMeta } from '../../../shared/helpers/pagination.js';
import { isValidEntity, isValidAction, ACTIVITY_ENTITIES, ACTIVITY_ACTIONS } from '../../../core/config/activity.js';
import * as model from '../models/activityModel.js';

/**
 * Fire-and-forget: ghi 1 activity event từ bất kỳ feature nào.
 * Không throw — tracking hỏng không được làm gãy request chính.
 */
export async function trackActivity(userId, entityType, entityId, action) {
  if (!isValidEntity(entityType) || !isValidAction(action) || entityId == null) return;
  try {
    await model.insertEvent(userId, entityType, entityId, action);
  } catch (error) {
    console.error('[activity] track failed:', error.message);
  }
}

export async function recordEvent(userId, body) {
  const { entity_type, entity_id, action } = body ?? {};
  if (!isValidEntity(entity_type)) {
    throw new BadRequestError(`entity_type phải là: ${ACTIVITY_ENTITIES.join(', ')}`);
  }
  if (!isValidAction(action)) {
    throw new BadRequestError(`action phải là: ${ACTIVITY_ACTIONS.join(', ')}`);
  }
  if (entity_id == null || String(entity_id).length === 0) {
    throw new BadRequestError('Thiếu entity_id.');
  }
  await model.insertEvent(userId, entity_type, entity_id, action);
}

export async function getStats(entityType, entityId) {
  if (!isValidEntity(entityType)) {
    throw new BadRequestError(`entity_type phải là: ${ACTIVITY_ENTITIES.join(', ')}`);
  }
  const rows = await model.aggregateByAction(entityType, entityId);
  const stats = Object.fromEntries(ACTIVITY_ACTIONS.map((a) => [a, 0]));
  for (const row of rows) stats[row.action] = row.count;
  return { entity_type: entityType, entity_id: String(entityId), stats };
}

export async function getTrending(query) {
  const entityType = query.entity_type || 'post';
  if (!isValidEntity(entityType)) {
    throw new BadRequestError(`entity_type phải là: ${ACTIVITY_ENTITIES.join(', ')}`);
  }
  const periodHours = Math.min(Math.max(parseInt(query.period_hours) || 24, 1), 720);
  const limit = Math.min(Math.max(parseInt(query.limit) || 10, 1), 50);
  const rows = await model.trending(entityType, periodHours, limit);
  return { entity_type: entityType, period_hours: periodHours, trending: rows };
}

export async function getHistory(userId, query) {
  const { page, limit, offset } = parsePaging(query);
  const filters = { entityType: query.entity_type || null, action: query.action || null };
  const [history, total] = await Promise.all([
    model.fetchHistory(userId, filters, limit, offset),
    model.countHistory(userId, filters),
  ]);
  return { history, pagination: buildPageMeta(total, page, limit) };
}
