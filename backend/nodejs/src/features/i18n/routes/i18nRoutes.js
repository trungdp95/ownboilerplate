import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import * as controller from '../controllers/i18nController.js';

const router = Router();
router.get('/languages', controller.listLanguages);
router.get('/catalog/:locale?', controller.getCatalog);
router.get('/user-language', requireAuth, controller.getUserLanguage);
router.patch('/user-language', requireAuth, controller.setUserLanguage);
export default router;
