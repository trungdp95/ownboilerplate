import * as service from '../services/auditService.js';

export async function listEvents(req, res, next) {
  try {
    return res.json(await service.listEvents(req.query));
  } catch (error) { return next(error); }
}
