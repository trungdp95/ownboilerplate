// config/feedback.js — Single source of truth cho app feedback.
// Bóc từ ~/quetnha (routes/feedback.js + admin/feedback.js).

export const FEEDBACK_TYPES = ['suggestion', 'bug', 'feature'];

// Vòng đời admin xử lý: pending → noted → done
export const FEEDBACK_STATUSES = ['pending', 'noted', 'done'];

export function isValidType(type) {
  return FEEDBACK_TYPES.includes(type);
}

export function isValidStatus(status) {
  return FEEDBACK_STATUSES.includes(status);
}
