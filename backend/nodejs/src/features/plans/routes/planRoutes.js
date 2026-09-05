import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import { requireAdmin } from '../../../core/middleware/requireAdmin.js';
import * as planController from '../controllers/planController.js';

const router = Router();

// Public: danh sách gói
router.get('/', planController.listPlansHandler);

// User: trạng thái plan + yêu cầu nâng cấp
router.get('/status',                          requireAuth, planController.getStatus);
router.post('/upgrade',                        requireAuth, planController.createUpgrade);
router.get('/upgrade/:id',                     requireAuth, planController.getUpgrade);
router.get('/upgrade-request/:ref_code/status', requireAuth, planController.getUpgradeByRefCode);

// Admin
router.get('/admin/requests',                  requireAuth, requireAdmin, planController.adminListRequests);
router.post('/admin/grant',                    requireAuth, requireAdmin, planController.adminGrant);

export default router;
