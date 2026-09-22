import { apiFetch } from './client';

export interface RefreshTokenResponse {
  token: string;
  refresh_token: string;
}

/** Core transport for refreshing an existing session; it has no UI/feature dependency. */
export function refreshSession(refreshToken: string) {
  return apiFetch<RefreshTokenResponse>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
}
