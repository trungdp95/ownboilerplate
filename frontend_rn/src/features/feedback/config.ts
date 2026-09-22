/** Port 1:1 từ backend/nodejs/src/core/config/feedback.js */
export const FEEDBACK_TYPES = ['suggestion', 'bug', 'feature'] as const;
export const FEEDBACK_STATUSES = ['pending', 'noted', 'done'] as const;
