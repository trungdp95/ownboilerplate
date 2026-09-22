import { apiFetch } from '../../core/api/client';
import { refreshSession } from '../../core/api/authTransport';
import type { AuthUser } from './types';

export interface LoginPayload    { identifier: string; password: string; }
export interface RegisterPayload { full_name: string; email: string; password: string; role: string; username?: string; phone?: string; province_code?: string; }
export interface AuthResponse    { token: string; refresh_token: string; user: AuthUser; }

export const authActions = {
  login: async (body: LoginPayload) => {
    return apiFetch<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) });
  },

  register: async (body: RegisterPayload) => {
    return apiFetch<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) });
  },

  completeGoogleSignup: async (body: { pending_token: string; full_name: string; phone: string; role: string; username?: string; province_code?: string }) => {
    return apiFetch<AuthResponse>('/auth/google/complete-signup', { method: 'POST', body: JSON.stringify(body) });
  },

  forgotPassword: async (email: string) => {
    return apiFetch<{ message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
  },

  resetPassword: async (email: string, otp: string, new_password: string) => {
    return apiFetch<{ message: string }>('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, otp, new_password }) });
  },

  verifyEmail: async (token: string) => {
    return apiFetch<{ message: string }>('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) });
  },

  resendVerification: async (email: string) => {
    return apiFetch<{ message: string }>('/auth/resend-verification', { method: 'POST', body: JSON.stringify({ email }) });
  },

  refresh: async (refresh_token: string) => {
    return refreshSession(refresh_token);
  },

  logout: async (refresh_token: string) => {
    return apiFetch<{ message: string }>('/auth/logout', { method: 'POST', body: JSON.stringify({ refresh_token }) });
  },

  logoutAll: async () => {
    return apiFetch<{ message: string }>('/auth/logout-all', { method: 'POST' });
  },

  getMe: async () => {
    return apiFetch<{ user: AuthUser }>('/auth/me');
  },

  googleAuth: async (credential: string) => {
    return apiFetch<AuthResponse | { needs_registration: true; pending_token: string; email: string; name: string; picture: string }>('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) });
  },

  googleAuthCode: async (code: string, redirectUri: string) => {
    return apiFetch<AuthResponse | { needs_registration: true; pending_token: string; email: string; name: string; picture: string }>('/auth/google/code', { method: 'POST', body: JSON.stringify({ code, redirectUri }) });
  },
};
