import * as service from '../services/reportService.js';

export async function createReport(req, res, next) {
  try {
    return res.status(201).json(await service.createReport(req.user.id, req.body));
  } catch (error) { return next(error); }
}

export async function listReports(req, res, next) {
  try {
    return res.json(await service.listReports(req.query));
  } catch (error) { return next(error); }
}

export async function getReport(req, res, next) {
  try {
    return res.json(await service.getReport(req.params.id, req.user.id, req.user.role));
  } catch (error) { return next(error); }
}

export async function reviewReport(req, res, next) {
  try {
    return res.json(await service.reviewReport(req.params.id, req.user.id, req.body));
  } catch (error) { return next(error); }
}
