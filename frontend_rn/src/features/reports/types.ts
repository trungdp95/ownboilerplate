import type { REPORT_ACTIONS, REPORT_REASONS, REPORT_STATUSES } from './config';

export type ReportReason = typeof REPORT_REASONS[number];
export type ReportStatus = typeof REPORT_STATUSES[number];
export type ReportAction = keyof typeof REPORT_ACTIONS;

export interface Report {
  id: string;
  entity_type: string;
  entity_id: string;
  reporter_id: string;
  reason: ReportReason;
  description: string | null;
  status: ReportStatus;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportPage {
  reports: Report[];
  pagination: { page: number; limit: number; total: number; pages: number };
}
