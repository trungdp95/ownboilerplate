import { AppError } from '../../shared/helpers/errors.js';

/**
 * Global error handling middleware
 * Catches errors thrown in controllers/services and returns appropriate HTTP responses
 */
export function errorHandler(err, req, res, next) {
  console.error('[Error]', err);

  // Handle custom AppError instances
  if (err instanceof AppError) {
    const response = {
      error: err.message,
    };

    // Add custom fields if present (e.g., email_not_verified)
    if (err.email_not_verified) {
      response.email_not_verified = true;
    }

    return res.status(err.statusCode).json(response);
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Token không hợp lệ.' });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Token đã hết hạn.' });
  }

  // Handle validation errors (e.g., from Zod or other validation libraries)
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message || 'Dữ liệu không hợp lệ.' });
  }

  // Handle database errors
  if (err.code && err.code.startsWith('23')) { // PostgreSQL constraint violations
    if (err.constraint === 'users_email_key') {
      return res.status(409).json({ error: 'Email đã được sử dụng.' });
    }
    if (err.constraint === 'users_username_key') {
      return res.status(409).json({ error: 'Tên người dùng đã tồn tại.' });
    }
    if (err.constraint === 'users_phone_key') {
      return res.status(409).json({ error: 'Số điện thoại đã được sử dụng.' });
    }
    return res.status(409).json({ error: 'Dữ liệu bị trùng lặp.' });
  }

  // Default to 500 Internal Server Error
  return res.status(500).json({ 
    error: process.env.NODE_ENV === 'production' 
      ? 'Lỗi máy chủ. Vui lòng thử lại.' 
      : err.message 
  });
}

/**
 * 404 Not Found handler
 * Must be placed after all routes
 */
export function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Không tìm thấy endpoint.' });
}
