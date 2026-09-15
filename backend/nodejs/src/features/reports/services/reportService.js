import { BadRequestError, ForbiddenError, NotFoundError, ConflictError } from '../../../shared/helpers/errors.js';
import { parsePaging, buildPageMeta } from '../../../shared/helpers/pagination.js';
import { isEntityTypeValid, entityExists } from '../../../shared/helpers/entityResolver.js';
import pool from '../../../core/database/connection.js';
import { REPORT_REASONS, REPORT_ACTIONS, isValidReason } from '../../../core/config/reports.js';
import { emitDomainEvent } from '../../../core/events/domainEvents.js';
import * as model from '../models/reportModel.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function assertEntityExists(entityType, entityId) {
  if (entityType === 'user') {
    if (!(await model.userExists(entityId))) throw new NotFoundError('Đối tượng báo cáo không tồn tại.');
    return;
  }
  // Chỉ kiểm tra tồn tại khi app đã đăng ký entity type với resolver.
  if (isEntityTypeValid(entityType)) {
    if (!(await entityExists(entityType, entityId, pool))) {
      throw new NotFoundError('Đối tượng báo cáo không tồn tại.');
    }
  }
}

export async function createReport(reporterId, body) {
  const { entity_type, entity_id, reason, description } = body ?? {};
  if (!entity_type || entity_id == null || String(entity_id).length === 0) {
    throw new BadRequestError('Thiếu entity_type hoặc entity_id.');
  }
  if (!isValidReason(reason)) {
    throw new BadRequestError(`Lý do không hợp lệ. Chọn: ${REPORT_REASONS.join(', ')}`);
  }
  if (description != null && String(description).length > 2000) {
    throw new BadRequestError('Mô tả tối đa 2000 ký tự.');
  }
  if (entity_type === 'user' && String(entity_id) === String(reporterId)) {
    throw new BadRequestError('Không thể tự báo cáo chính mình.');
  }

  await assertEntityExists(entity_type, entity_id);

  if (await model.findOpenReport(reporterId, entity_type, entity_id)) {
    throw new ConflictError('Bạn đã báo cáo đối tượng này rồi. Vui lòng chờ xử lý.');
  }

  const report = await model.insertReport(reporterId, entity_type, entity_id, reason, description);
  void emitDomainEvent('audit.recorded', {
    actorId: reporterId, action: 'report.create',
    details: { entityType: entity_type, entityId: entity_id, meta: { report_id: report.id, reason } },
  });

  return { message: 'Đã ghi nhận báo cáo. Cảm ơn bạn đã giúp cộng đồng an toàn hơn!', report };
}

export async function getReport(id, userId, userRole) {
  if (!UUID_RE.test(String(id))) throw new NotFoundError('Báo cáo không tồn tại.');
  const report = await model.findReportById(id);
  if (!report) throw new NotFoundError('Báo cáo không tồn tại.');
  const isAdmin = String(userRole ?? '').toUpperCase() === 'ADMIN';
  if (!isAdmin && String(report.reporter_id) !== String(userId)) {
    throw new NotFoundError('Báo cáo không tồn tại.');
  }
  return { report };
}

export async function listReports(query) {
  const { page, limit, offset } = parsePaging(query, { maxLimit: 100 });
  const filters = { status: query.status || 'open', entityType: query.entity_type || null };
  const [reports, total] = await Promise.all([
    model.fetchReports(filters, limit, offset),
    model.countReports(filters),
  ]);
  return { reports, pagination: buildPageMeta(total, page, limit) };
}

export async function reviewReport(id, reviewerId, body) {
  if (!UUID_RE.test(String(id))) throw new NotFoundError('Báo cáo không tồn tại.');
  const { action, resolution_notes } = body ?? {};
  const status = REPORT_ACTIONS[action];
  if (!status) {
    throw new BadRequestError(`action phải là: ${Object.keys(REPORT_ACTIONS).join(', ')}`);
  }
  const report = await model.updateReportStatus(id, status, reviewerId, resolution_notes);
  if (!report) throw new NotFoundError('Báo cáo không tồn tại.');

  void emitDomainEvent('audit.recorded', {
    actorId: reviewerId, action: `report.${action}`,
    details: { entityType: report.entity_type, entityId: report.entity_id, meta: { report_id: report.id, status } },
  });

  if (status === 'resolved' || status === 'rejected') {
    void emitDomainEvent('notification.requested', {
      userId: report.reporter_id, actorId: reviewerId, type: 'report', referenceId: report.id,
      content: status === 'resolved' ? 'Báo cáo của bạn đã được xử lý.' : 'Báo cáo của bạn đã được xem xét và đóng lại.',
    });
  }

  return { message: 'Đã cập nhật báo cáo.', report };
}
