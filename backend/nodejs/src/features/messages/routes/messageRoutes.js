import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import * as controller from '../controllers/messageController.js';

const router = Router();
router.get('/conversations', requireAuth, controller.listConversations);
router.delete('/bulk', requireAuth, controller.deleteMessages);
router.delete('/:messageId', requireAuth, controller.deleteMessage);
router.get('/:userId', requireAuth, controller.getThread);
router.post('/:userId', requireAuth, controller.sendMessage);

export default router;
