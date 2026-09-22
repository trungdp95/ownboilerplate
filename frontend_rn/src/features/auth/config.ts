export const AUTH_ROLES = ['BUYER', 'BROKER'] as const;
export type AuthRole = (typeof AUTH_ROLES)[number];

export const AUTH_STORAGE_KEYS = {
  token: 'hm_token',
  refreshToken: 'hm_refresh_token',
  user: 'hm_user',
} as const;
