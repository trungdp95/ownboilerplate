import * as service from '../services/blockService.js';
import { logEvent } from '../../audit/index.js';

export async function blockUser(req, res, next) {
  try {
    const result = await service.blockUser(req.user.id, req.params.userId);
    logEvent(req.user.id, 'block.create', { entityType: 'user', entityId: req.params.userId, ip: req.ip });
    return res.status(201).json(result);
  } catch (error) { return next(error); }
}

export async function unblockUser(req, res, next) {
  try {
    const result = await service.unblockUser(req.user.id, req.params.userId);
    logEvent(req.user.id, 'block.delete', { entityType: 'user', entityId: req.params.userId, ip: req.ip });
    return res.json(result);
  } catch (error) { return next(error); }
}

export async function listBlocks(req, res, next) {
  try {
    return res.json(await service.listBlocks(req.user.id, req.query));
  } catch (error) { return next(error); }
}

export async function checkBlock(req, res, next) {
  try {
    return res.json(await service.checkBlock(req.user.id, req.params.userId));
  } catch (error) { return next(error); }
}
