import { API_BASE_URL } from '../config/env';
import { getItem, setItem, removeItem } from '../storage/secureStorage';

export interface ApiResponse<T = any> {
  ok: boolean;
  status?: number;
  data?: T;
  error?: string | null;
}

async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
  accessToken?: string
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;

  const headers = new Headers({
    'Content-Type': 'application/json',
  });
  new Headers(options.headers).forEach((value, key) => headers.set(key, value));

  const locale = await getItem('boilerplate_locale');
  if (locale) headers.set('X-App-Language', locale);

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => null);

    return {
      ok: res.ok,
      status: res.status,
      data: data as T,
      error: data?.error || null,
    };
  } catch (err) {
    console.error('[apiFetch] Error:', err);
    return {
      ok: false,
      error: 'Network error. Please check your connection.',
    };
  }
}

export async function getFreshToken(): Promise<string | null> {
  const refreshToken = await getItem('hm_refresh_token');
  if (!refreshToken) return null;

  try {
    const res = await apiFetch<{ token: string; refresh_token: string }>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (res.ok && res.data) {
      await setItem('hm_token', res.data.token);
      await setItem('hm_refresh_token', res.data.refresh_token);
      return res.data.token;
    }

    await removeItem('hm_token');
    await removeItem('hm_refresh_token');
    await removeItem('hm_user');
    return null;
  } catch {
    return null;
  }
}

export { apiFetch };
