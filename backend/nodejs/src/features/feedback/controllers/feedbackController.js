import * as service from '../services/feedbackService.js';

export async function submitFeedback(req, res, next) {
  try {
    return res.status(201).json(await service.submitFeedback(req.user.id, req.body));
  } catch (error) { return next(error); }
}

export async function listFeedback(req, res, next) {
  try {
    return res.json(await service.listFeedback(req.query));
  } catch (error) { return next(error); }
}

export async function listOwnFeedback(req, res, next) {
  try {
    return res.json(await service.listOwnFeedback(req.user.id, req.query));
  } catch (error) { return next(error); }
}

export async function reviewFeedback(req, res, next) {
  try {
    return res.json(await service.reviewFeedback(req.params.id, req.user.id, req.body));
  } catch (error) { return next(error); }
}
