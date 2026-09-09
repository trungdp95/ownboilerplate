import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import { requireRole } from '../../../core/middleware/rbac.js';
import * as controller from '../controllers/reportController.js';

const router = Router();

router.post('/', requireAuth, controller.createReport);
router.get('/', requireAuth, requireRole('ADMIN'), controller.listReports);
router.get('/:id', requireAuth, controller.getReport);
router.patch('/:id', requireAuth, requireRole('ADMIN'), controller.reviewReport);

export default router;
