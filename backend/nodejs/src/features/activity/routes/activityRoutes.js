import { Router } from 'express';
import { requireAuth, optionalAuth } from '../../../core/middleware/authMiddleware.js';
import * as controller from '../controllers/activityController.js';

const router = Router();

// Public reads
router.get('/trending', controller.getTrending);
router.get('/stats/:entityType/:entityId', controller.getStats);

// Authenticated
router.get('/history', requireAuth, controller.getHistory);
router.post('/', optionalAuth, controller.recordEvent);

export default router;
