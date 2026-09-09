import { parsePaging, buildPageMeta } from '../../../shared/helpers/pagination.js';
import * as model from '../models/auditModel.js';

/**
 * Ghi 1 dòng audit. Fire-and-forget — không bao giờ throw, không chặn luồng chính.
 *
 *   import { logEvent } from '../audit/index.js';
 *   await logEvent(req.user.id, 'report.resolve', {
 *     entityType: 'report', entityId: id, meta: { resolution: 'dismiss' }, ip: req.ip,
 *   });
 *
 * @param {number|null} actorId
 * @param {string} action  — quy ước "<domain>.<verb>" (report.resolve, user.ban, ...)
 * @param {{ entityType?: string, entityId?: string|number, meta?: object, ip?: string }} [opts]
 */
export async function logEvent(actorId, action, opts = {}) {
  if (!action) return;
  try {
    await model.insertEvent({
      actorId,
      action,
      entityType: opts.entityType,
      entityId: opts.entityId,
      meta: opts.meta,
      ip: opts.ip,
    });
  } catch (error) {
    console.error('[audit] logEvent failed:', error.message);
  }
}

export async function listEvents(query) {
  const { page, limit, offset } = parsePaging(query, { maxLimit: 100 });
  const filters = {
    actorId: query.actor_id != null && query.actor_id !== '' ? Number(query.actor_id) : null,
    action: query.action || null,
    entityType: query.entity_type || null,
    entityId: query.entity_id || null,
  };
  const [events, total] = await Promise.all([
    model.fetchEvents(filters, limit, offset),
    model.countEvents(filters),
  ]);
  return { events, pagination: buildPageMeta(total, page, limit) };
}
