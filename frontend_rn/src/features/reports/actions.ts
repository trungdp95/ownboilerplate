import { apiFetch, type ApiResponse } from '../../core/api/client';
import { getToken } from '../../core/utils/auth';
import type { Report, ReportAction, ReportPage, ReportReason } from './types';

async function authToken(): Promise<string> {
  const token = await getToken();
  if (!token) throw new Error('Bạn cần đăng nhập để thực hiện thao tác này.');
  return token;
}

async function assertOk<T>(request: Promise<ApiResponse<T>>): Promise<T> {
  const response = await request;
  if (!response.ok || !response.data) throw new Error(response.error || 'Không thể xử lý báo cáo.');
  return response.data;
}

export const reportActions = {
  async create(input: { entity_type: string; entity_id: string; reason: ReportReason; description?: string }): Promise<Report> {
    const token = await authToken();
    const data = await assertOk(apiFetch<{ message: string; report: Report }>('/reports', {
      method: 'POST', body: JSON.stringify(input),
    }, token));
    return data.report;
  },

  /** ADMIN — status mặc định 'open', dùng status='all' để lấy hết. */
  async list(opts: { status?: string; entityType?: string; page?: number; limit?: number } = {}): Promise<ReportPage> {
    const token = await authToken();
    const params = new URLSearchParams();
    if (opts.status) params.set('status', opts.status);
    if (opts.entityType) params.set('entity_type', opts.entityType);
    params.set('page', String(opts.page ?? 1));
    params.set('limit', String(opts.limit ?? 20));
    return assertOk(apiFetch<ReportPage>(`/reports?${params.toString()}`, {}, token));
  },

  async get(id: string): Promise<Report> {
    const token = await authToken();
    const data = await assertOk(apiFetch<{ report: Report }>(`/reports/${encodeURIComponent(id)}`, {}, token));
    return data.report;
  },

  /** ADMIN */
  async update(id: string, input: { action: ReportAction; resolution_notes?: string }): Promise<Report> {
    const token = await authToken();
    const data = await assertOk(apiFetch<{ message: string; report: Report }>(`/reports/${encodeURIComponent(id)}`, {
      method: 'PATCH', body: JSON.stringify(input),
    }, token));
    return data.report;
  },
};
