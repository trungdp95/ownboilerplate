import { Router } from 'express';
import { loginLimiter, emailLimiter, otpLimiter } from '../../../core/middleware/authLimiters.js';
import { requireAuth, optionalAuth } from '../../../core/middleware/authMiddleware.js';
import * as authController from '../controllers/authController.js';

const router = Router();

// Public routes
router.post('/login', loginLimiter, authController.login);
router.post('/register', emailLimiter, authController.register);
router.post('/verify-email', authController.verifyEmail);
router.post('/forgot-password', emailLimiter, authController.forgotPassword);
router.post('/reset-password', otpLimiter, authController.resetPassword);
router.post('/resend-verification', emailLimiter, authController.resendVerification);
router.post('/google', authController.googleAuth);
router.post('/google/complete-signup', authController.completeGoogleSignup);
router.post('/google/code', authController.googleAuthCode);
router.post('/refresh', authController.refreshAccessToken);

// Protected routes
router.post('/logout', requireAuth, authController.logout);
router.post('/logout-all', requireAuth, authController.logoutAll);
router.get('/me', requireAuth, authController.getMe);

export default router;
