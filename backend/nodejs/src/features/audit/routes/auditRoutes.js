import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import { requireRole } from '../../../core/middleware/rbac.js';
import * as controller from '../controllers/auditController.js';

const router = Router();

// GET /audit?actor_id=&action=&entity_type=&entity_id=&page=&limit=
router.get('/', requireAuth, requireRole('ADMIN'), controller.listEvents);

export default router;
