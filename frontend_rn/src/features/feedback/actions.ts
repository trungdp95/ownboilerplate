import { apiFetch, type ApiResponse } from '../../core/api/client';
import { getToken } from '../../core/utils/auth';
import type { Feedback, FeedbackPage, FeedbackStatus, FeedbackType } from './types';

async function authToken(): Promise<string> {
  const token = await getToken();
  if (!token) throw new Error('Bạn cần đăng nhập để gửi góp ý.');
  return token;
}

async function assertOk<T>(request: Promise<ApiResponse<T>>): Promise<T> {
  const response = await request;
  if (!response.ok || !response.data) throw new Error(response.error || 'Không thể xử lý góp ý.');
  return response.data;
}

export const feedbackActions = {
  /**
   * Ảnh đính kèm: client tự upload qua feature `upload` (POST /upload/images → poll
   * GET /upload/status/:tempId) rồi truyền `image_url` cuối cùng vào đây.
   */
  async create(input: { type?: FeedbackType; content: string; image_url?: string }): Promise<string> {
    const token = await authToken();
    const data = await assertOk(apiFetch<{ id: string }>('/feedback', {
      method: 'POST', body: JSON.stringify(input),
    }, token));
    return data.id;
  },

  async mine(page = 1, limit = 20): Promise<FeedbackPage> {
    const token = await authToken();
    return assertOk(apiFetch<FeedbackPage>(`/feedback/mine?page=${page}&limit=${limit}`, {}, token));
  },

  /** ADMIN */
  async list(opts: { status?: FeedbackStatus; type?: FeedbackType; page?: number; limit?: number } = {}): Promise<FeedbackPage> {
    const token = await authToken();
    const params = new URLSearchParams();
    if (opts.status) params.set('status', opts.status);
    if (opts.type) params.set('type', opts.type);
    params.set('page', String(opts.page ?? 1));
    params.set('limit', String(opts.limit ?? 20));
    return assertOk(apiFetch<FeedbackPage>(`/feedback?${params.toString()}`, {}, token));
  },

  /** ADMIN */
  async update(id: string, input: { status?: FeedbackStatus; admin_note?: string }): Promise<Feedback> {
    const token = await authToken();
    const data = await assertOk(apiFetch<{ feedback: Feedback }>(`/feedback/${encodeURIComponent(id)}`, {
      method: 'PATCH', body: JSON.stringify(input),
    }, token));
    return data.feedback;
  },
};
