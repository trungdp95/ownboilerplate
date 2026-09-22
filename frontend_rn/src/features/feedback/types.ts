import type { FEEDBACK_STATUSES, FEEDBACK_TYPES } from './config';

export type FeedbackType = typeof FEEDBACK_TYPES[number];
export type FeedbackStatus = typeof FEEDBACK_STATUSES[number];

export interface Feedback {
  id: string;
  user_id: string;
  username?: string;
  full_name?: string;
  type: FeedbackType;
  content: string;
  image_url: string | null;
  status: FeedbackStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedbackPage {
  feedback: Feedback[];
  pagination: { page: number; limit: number; total: number; pages: number };
}
