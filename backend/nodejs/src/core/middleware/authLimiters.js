import rateLimit from 'express-rate-limit';

// 10 lần / 15 phút / IP
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Forgot password & resend verification: 5 lần / 15 phút / IP (chống spam email)
export const emailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Reset password (brute-force OTP): 5 lần / 15 phút / IP
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Quá nhiều lần nhập sai mã OTP. Vui lòng yêu cầu mã mới sau 15 phút.' },
  standardHeaders: true,
  legacyHeaders: false,
});
