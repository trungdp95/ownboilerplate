import { apiFetch, type ApiResponse } from '../../core/api/client';
import { getToken } from '../../core/utils/auth';
import type { BlockCheck, BlockedPage } from './types';

async function authToken(): Promise<string> {
  const token = await getToken();
  if (!token) throw new Error('Bạn cần đăng nhập để thực hiện thao tác này.');
  return token;
}

async function assertOk<T>(request: Promise<ApiResponse<T>>): Promise<T> {
  const response = await request;
  if (!response.ok || !response.data) throw new Error(response.error || 'Không thể xử lý yêu cầu.');
  return response.data;
}

export const blockActions = {
  async list(page = 1, limit = 20): Promise<BlockedPage> {
    const token = await authToken();
    return assertOk(apiFetch<BlockedPage>(`/blocks?page=${page}&limit=${limit}`, {}, token));
  },

  async check(userId: string): Promise<BlockCheck> {
    const token = await authToken();
    return assertOk(apiFetch<BlockCheck>(`/blocks/check/${encodeURIComponent(userId)}`, {}, token));
  },

  async block(userId: string): Promise<void> {
    const token = await authToken();
    await assertOk(apiFetch(`/blocks/${encodeURIComponent(userId)}`, { method: 'POST' }, token));
  },

  async unblock(userId: string): Promise<void> {
    const token = await authToken();
    await assertOk(apiFetch(`/blocks/${encodeURIComponent(userId)}`, { method: 'DELETE' }, token));
  },
};
