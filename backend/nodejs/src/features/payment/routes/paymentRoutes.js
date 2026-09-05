import { Router } from 'express';
import { requireAuth } from '../../../core/middleware/authMiddleware.js';
import * as paymentController from '../controllers/paymentController.js';

const router = Router();

// POST /api/payments — create payment request + return QR
router.post('/', requireAuth, paymentController.createPayment);

// GET /api/payments/:id — poll payment status
router.get('/:id', requireAuth, paymentController.getPayment);

// POST /api/payments/:id/cancel — cancel pending request
router.post('/:id/cancel', requireAuth, paymentController.cancelPayment);

export default router;
