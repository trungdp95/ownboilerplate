/** Port 1:1 từ backend/nodejs/src/core/config/reports.js — override/extend ở app khi cần. */
export const REPORT_REASONS = [
  'spam',
  'harassment',
  'inappropriate',
  'misinformation',
  'scam',
  'impersonation',
  'other',
] as const;

export const REPORT_STATUSES = ['open', 'reviewing', 'resolved', 'rejected'] as const;

export const REPORT_ACTIONS = {
  reviewing: 'reviewing',
  resolve: 'resolved',
  dismiss: 'rejected',
} as const;
