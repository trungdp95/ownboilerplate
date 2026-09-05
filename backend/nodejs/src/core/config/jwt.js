if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
  throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be set in environment variables.');
}
export const JWT_SECRET          = process.env.JWT_SECRET;
export const JWT_REFRESH_SECRET  = process.env.JWT_REFRESH_SECRET;
export const JWT_EXPIRES         = '15m';
export const JWT_REFRESH_EXPIRES = '45d';
export const REFRESH_TOKEN_TTL_MS = 45 * 24 * 60 * 60 * 1000; // 45 ngày tính ms cho DB
