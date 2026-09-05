/**
 * Request helpers - reusable functions for HTTP request handling
 */

export function getBearerToken(req) {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : null;
}

export function getClientIp(req) {
  return req.ip || req.socket?.remoteAddress || null;
}

export function getUserAgent(req) {
  return req.headers['user-agent']?.slice(0, 255) || null;
}
