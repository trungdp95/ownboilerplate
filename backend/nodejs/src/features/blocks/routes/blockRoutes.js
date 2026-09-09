import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import * as controller from '../controllers/blockController.js';

const router = Router();

router.get('/check/:userId', requireAuth, controller.checkBlock);
router.get('/', requireAuth, controller.listBlocks);
router.post('/:userId', requireAuth, controller.blockUser);
router.delete('/:userId', requireAuth, controller.unblockUser);

export default router;
