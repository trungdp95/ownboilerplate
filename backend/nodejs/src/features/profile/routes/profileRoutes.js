import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import * as controller from '../controllers/profileController.js';

const router = Router();

router.get('/me', requireAuth, controller.getMe);
router.patch('/me', requireAuth, controller.updateMe);
router.patch('/me/password', requireAuth, controller.changePassword);
router.patch('/me/email', requireAuth, controller.changeEmail);
router.delete('/me', requireAuth, controller.deactivateAccount);
router.get('/:identifier', controller.getPublicProfile);

export default router;
