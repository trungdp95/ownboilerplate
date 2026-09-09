import * as service from '../services/ratingService.js';

export async function submitRating(req, res, next) {
  try {
    return res.status(201).json(await service.submitRating(req.user.id, req.body));
  } catch (error) { return next(error); }
}

export async function listRatings(req, res, next) {
  try {
    return res.json(await service.listRatings(req.query));
  } catch (error) { return next(error); }
}

export async function getSummary(req, res, next) {
  try {
    return res.json(await service.getSummary(req.params.subjectType, req.params.subjectId));
  } catch (error) { return next(error); }
}

export async function removeRating(req, res, next) {
  try {
    return res.json(await service.removeRating(req.params.id, req.user.id));
  } catch (error) { return next(error); }
}
