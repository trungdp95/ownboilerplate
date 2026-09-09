import * as service from '../services/activityService.js';

export async function recordEvent(req, res, next) {
  try {
    await service.recordEvent(req.user?.id ?? null, req.body);
    return res.status(201).json({ message: 'Đã ghi nhận.' });
  } catch (error) { return next(error); }
}

export async function getStats(req, res, next) {
  try {
    return res.json(await service.getStats(req.params.entityType, req.params.entityId));
  } catch (error) { return next(error); }
}

export async function getTrending(req, res, next) {
  try {
    return res.json(await service.getTrending(req.query));
  } catch (error) { return next(error); }
}

export async function getHistory(req, res, next) {
  try {
    return res.json(await service.getHistory(req.user.id, req.query));
  } catch (error) { return next(error); }
}
