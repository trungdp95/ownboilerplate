import * as service from '../services/blockService.js';

export async function blockUser(req, res, next) {
  try {
    return res.status(201).json(await service.blockUser(req.user.id, req.params.userId));
  } catch (error) { return next(error); }
}

export async function unblockUser(req, res, next) {
  try {
    return res.json(await service.unblockUser(req.user.id, req.params.userId));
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
