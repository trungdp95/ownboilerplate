import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import * as controller from '../controllers/ratingController.js';

const router = Router();

router.get('/summary/:subjectType/:subjectId', controller.getSummary);
router.get('/', controller.listRatings);
router.post('/', requireAuth, controller.submitRating);
router.delete('/:id', requireAuth, controller.removeRating);

export default router;
