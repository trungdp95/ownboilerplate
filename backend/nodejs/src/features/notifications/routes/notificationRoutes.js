import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import * as notificationController from '../controllers/notificationController.js';

const router = Router();

// Static paths trước /:id
router.get('/',                   requireAuth, notificationController.getNotifications);
router.get('/unread-count',       requireAuth, notificationController.getUnread);
router.post('/read-all',          requireAuth, notificationController.readAllNotifications);

// Dynamic /:id paths
router.post('/:id/read',          requireAuth, notificationController.readNotification);
router.delete('/:id',             requireAuth, notificationController.removeNotification);

export default router;
