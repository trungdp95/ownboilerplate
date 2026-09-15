import { BadRequestError, NotFoundError } from '../../../shared/helpers/errors.js';
import { parsePaging, buildPageMeta } from '../../../shared/helpers/pagination.js';
import * as model from '../models/blockModel.js';
import { filterBlockedUsers, isUserInteractionBlocked } from '../../../core/policies/userBlocking.js';

function parseUserId(value) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) throw new BadRequestError('Invalid user id.');
  return parsed;
}

export async function blockUser(blockerId, rawBlockedId) {
  const blockedId = parseUserId(rawBlockedId);
  if (Number(blockerId) === blockedId) throw new BadRequestError('Không thể tự chặn chính mình.');
  if (!(await model.findActiveUser(blockedId))) throw new NotFoundError('Người dùng không tồn tại.');
  await model.insertBlock(Number(blockerId), blockedId);
  return { message: 'Đã chặn người dùng.' };
}

export async function unblockUser(blockerId, rawBlockedId) {
  const blockedId = parseUserId(rawBlockedId);
  const removed = await model.deleteBlock(Number(blockerId), blockedId);
  if (removed === 0) throw new NotFoundError('Bạn chưa chặn người dùng này.');
  return { message: 'Đã bỏ chặn người dùng.' };
}

export async function listBlocks(blockerId, query) {
  const { page, limit, offset } = parsePaging(query);
  const [blocks, total] = await Promise.all([
    model.fetchBlocks(Number(blockerId), limit, offset),
    model.countBlocks(Number(blockerId)),
  ]);
  return { blocks, pagination: buildPageMeta(total, page, limit) };
}

export async function checkBlock(viewerId, rawOtherId) {
  const otherId = parseUserId(rawOtherId);
  return model.blockStatus(Number(viewerId), otherId);
}

// ── Integration helpers — feature khác import ──────────────────────────────

/** True nếu a chặn b hoặc b chặn a. Dùng để gate messages / notifications. */
export async function isBlockedEitherWay(aId, bId) {
  return isUserInteractionBlocked(aId, bId);
}

/** Loại khỏi `list` những item thuộc về user có quan hệ block với viewer. */
export async function filterBlocked(list, viewerId, getId = (item) => item.user_id ?? item.id) {
  return filterBlockedUsers(list, viewerId, getId);
}
