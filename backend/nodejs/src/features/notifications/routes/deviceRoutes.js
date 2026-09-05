import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import * as notificationController from '../controllers/notificationController.js';

const router = Router();

// POST /devices — đăng ký FCM token
router.post('/', requireAuth, notificationController.registerDevice);

// GET /devices — danh sách thiết bị
router.get('/', requireAuth, notificationController.listDevices);

// DELETE /devices — huỷ đăng ký token
router.delete('/', requireAuth, notificationController.unregisterDevice);

export default router;
