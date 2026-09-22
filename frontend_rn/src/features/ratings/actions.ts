import { apiFetch, type ApiResponse } from '../../core/api/client';
import { getToken } from '../../core/utils/auth';
import type { Rating, RatingPage, RatingSummary, RatingUpsertResult } from './types';

async function authToken(): Promise<string> {
  const token = await getToken();
  if (!token) throw new Error('Bạn cần đăng nhập để đánh giá.');
  return token;
}

async function assertOk<T>(request: Promise<ApiResponse<T>>): Promise<T> {
  const response = await request;
  if (!response.ok || !response.data) throw new Error(response.error || 'Không thể xử lý đánh giá.');
  return response.data;
}

export const ratingActions = {
  /** Upsert — 1 người 1 đánh giá / subject. */
  async upsert(input: { subject_type: string; subject_id: string; rating: number; body?: string; tags?: string[] }): Promise<RatingUpsertResult> {
    const token = await authToken();
    const data = await assertOk(apiFetch<Rating & { created?: boolean }>('/ratings', {
      method: 'POST', body: JSON.stringify(input),
    }, token));
    const { created, ...rating } = data as any;
    return { rating, created: Boolean(created) };
  },

  async list(subjectType: string, subjectId: string, page = 1, limit = 20): Promise<RatingPage> {
    const params = new URLSearchParams({
      subject_type: subjectType,
      subject_id: subjectId,
      page: String(page),
      limit: String(limit),
    });
    return assertOk(apiFetch<RatingPage>(`/ratings?${params.toString()}`));
  },

  async summary(subjectType: string, subjectId: string): Promise<RatingSummary> {
    return assertOk(apiFetch<RatingSummary>(
      `/ratings/summary/${encodeURIComponent(subjectType)}/${encodeURIComponent(subjectId)}`
    ));
  },

  async remove(id: string): Promise<void> {
    const token = await authToken();
    await assertOk(apiFetch(`/ratings/${encodeURIComponent(id)}`, { method: 'DELETE' }, token));
  },
};
