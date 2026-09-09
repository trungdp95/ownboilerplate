import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import { requireRole } from '../../../core/middleware/rbac.js';
import * as controller from '../controllers/feedbackController.js';

const router = Router();

router.get('/mine', requireAuth, controller.listOwnFeedback);
router.get('/', requireAuth, requireRole('ADMIN'), controller.listFeedback);
router.post('/', requireAuth, controller.submitFeedback);
router.patch('/:id', requireAuth, requireRole('ADMIN'), controller.reviewFeedback);

export default router;
