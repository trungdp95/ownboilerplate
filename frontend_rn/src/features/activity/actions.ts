import { apiFetch, type ApiResponse } from '../../core/api/client';
import { getToken } from '../../core/utils/auth';
import type { ActivityAction, ActivityHistoryPage, ActivityStats, TrendingPage } from './types';

async function assertOk<T>(request: Promise<ApiResponse<T>>): Promise<T> {
  const response = await request;
  if (!response.ok || !response.data) throw new Error(response.error || 'Không thể xử lý hoạt động.');
  return response.data;
}

export const activityActions = {
  /** Fire-and-forget: không throw, dùng optional token (đăng nhập không bắt buộc). */
  async track(entityType: string, entityId: string, action: ActivityAction): Promise<void> {
    const token = await getToken();
    try {
      await apiFetch('/activity', {
        method: 'POST',
        body: JSON.stringify({ entity_type: entityType, entity_id: entityId, action }),
      }, token || undefined);
    } catch {
      // silent — tracking không được chặn luồng chính
    }
  },

  async stats(entityType: string, entityId: string): Promise<ActivityStats> {
    return assertOk(apiFetch<ActivityStats>(
      `/activity/stats/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}`
    ));
  },

  async trending(entityType: string, periodHours = 24, limit = 10): Promise<TrendingPage> {
    const params = new URLSearchParams({
      entity_type: entityType,
      period_hours: String(periodHours),
      limit: String(limit),
    });
    return assertOk(apiFetch<TrendingPage>(`/activity/trending?${params.toString()}`));
  },

  async history(opts: { entityType?: string; action?: ActivityAction; page?: number; limit?: number } = {}): Promise<ActivityHistoryPage> {
    const token = await getToken();
    if (!token) throw new Error('Bạn cần đăng nhập để xem lịch sử hoạt động.');
    const params = new URLSearchParams();
    if (opts.entityType) params.set('entity_type', opts.entityType);
    if (opts.action) params.set('action', opts.action);
    params.set('page', String(opts.page ?? 1));
    params.set('limit', String(opts.limit ?? 20));
    return assertOk(apiFetch<ActivityHistoryPage>(`/activity/history?${params.toString()}`, {}, token));
  },
};
