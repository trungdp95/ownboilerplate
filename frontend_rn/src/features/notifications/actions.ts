import { apiFetch, type ApiResponse } from '../../core/api/client';
import { getToken } from '../../core/utils/auth';
import type { AppNotification, NotificationPage } from './types';

interface BackendNotification {
  id: string;
  actor_id?: string | null;
  type: string;
  reference_id?: string | null;
  content?: string | null;
  read_at?: string | null;
  created_at: string;
  username?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
  actor?: { full_name?: string | null; avatar_url?: string | null } | null;
}

interface BackendPage {
  notifications: BackendNotification[];
  unread_count: number;
  pagination: NotificationPage['pagination'];
}

export function mapNotification(item: BackendNotification): AppNotification {
  return {
    id: String(item.id),
    type: item.type,
    referenceId: item.reference_id ? String(item.reference_id) : null,
    content: item.content ?? '',
    readAt: item.read_at ?? null,
    createdAt: item.created_at,
    actor: {
      id: item.actor_id ? String(item.actor_id) : null,
      name: item.actor?.full_name ?? item.full_name ?? item.username ?? null,
      avatarUrl: item.actor?.avatar_url ?? item.avatar_url ?? null,
    },
  };
}

async function authToken(): Promise<string> {
  const token = await getToken();
  if (!token) throw new Error('Bạn cần đăng nhập để xem thông báo.');
  return token;
}

async function assertOk<T>(request: Promise<ApiResponse<T>>): Promise<T> {
  const response = await request;
  if (!response.ok || !response.data) throw new Error(response.error || 'Không thể tải thông báo.');
  return response.data;
}

export const notificationActions = {
  async list(page = 1, limit = 20): Promise<NotificationPage> {
    const token = await authToken();
    const data = await assertOk(apiFetch<BackendPage>(`/notifications?page=${page}&limit=${limit}`, {}, token));
    return { ...data, notifications: data.notifications.map(mapNotification), unreadCount: data.unread_count };
  },

  async unreadCount(): Promise<number> {
    const token = await authToken();
    const data = await assertOk(apiFetch<{ unread_count: number }>('/notifications/unread-count', {}, token));
    return Number(data.unread_count) || 0;
  },

  async markRead(id: string): Promise<void> {
    const token = await authToken();
    await assertOk(apiFetch(`/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }, token));
  },

  async markAllRead(): Promise<void> {
    const token = await authToken();
    await assertOk(apiFetch('/notifications/read-all', { method: 'POST' }, token));
  },

  async remove(id: string): Promise<void> {
    const token = await authToken();
    await assertOk(apiFetch(`/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' }, token));
  },

  async registerDevice(token: string): Promise<void> {
    const authTok = await authToken();
    await assertOk(apiFetch('/devices', {
      method: 'POST', body: JSON.stringify({ token, platform: 'mobile' }),
    }, authTok));
  },

  async unregisterDevice(token: string): Promise<void> {
    const authTok = await authToken();
    await assertOk(apiFetch('/devices', {
      method: 'DELETE', body: JSON.stringify({ token }),
    }, authTok));
  },
};
