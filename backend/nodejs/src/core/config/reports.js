// config/reports.js — Single source of truth cho abuse reports.
// Bóc từ ~/quetnha (reason list). Bỏ 'contact_info' / 'duplicate' (đặc thù rao vặt).
// Khi bóc sang app: thêm reason riêng vào REPORT_REASONS.

export const REPORT_REASONS = [
  'spam',
  'harassment',
  'inappropriate',
  'misinformation',
  'scam',
  'impersonation',
  'other',
];

// Vòng đời: open → reviewing → resolved | rejected
export const REPORT_STATUSES = ['open', 'reviewing', 'resolved', 'rejected'];

// action ở PATCH → status đích
export const REPORT_ACTIONS = {
  reviewing: 'reviewing',
  resolve: 'resolved',
  dismiss: 'rejected',
};

export function isValidReason(reason) {
  return REPORT_REASONS.includes(reason);
}
