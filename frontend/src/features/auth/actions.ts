'use server';

import { apiFetch } from '../../core/api/client';
import type { AuthUser } from './types';

export interface LoginPayload    { identifier: string; password: string; }
export interface RegisterPayload { full_name: string; email: string; password: string; role: string; username?: string; phone?: string; province_code?: string; }
export interface AuthResponse    { token: string; refresh_token: string; user: AuthUser; }

export const authActions = {
  login: async (body: LoginPayload) => {
    const res = await apiFetch<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) });
    return res;
  },

  register: async (body: RegisterPayload) => {
    const res = await apiFetch<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) });
    return res;
  },

  completeGoogleSignup: async (body: { pending_token: string; full_name: string; phone: string; role: string; username?: string; province_code?: string }) => {
    const res = await apiFetch<AuthResponse>('/auth/google/complete-signup', { method: 'POST', body: JSON.stringify(body) });
    return res;
  },

  forgotPassword: async (email: string) => {
    const res = await apiFetch<{ message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
    return res;
  },

  resetPassword: async (email: string, otp: string, new_password: string) => {
    const res = await apiFetch<{ message: string }>('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, otp, new_password }) });
    return res;
  },

  verifyEmail: async (token: string) => {
    const res = await apiFetch<{ message: string }>('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) });
    return res;
  },

  resendVerification: async (email: string) => {
    const res = await apiFetch<{ message: string }>('/auth/resend-verification', { method: 'POST', body: JSON.stringify({ email }) });
    return res;
  },

  refresh: async (refresh_token: string) => {
    const res = await apiFetch<{ token: string; refresh_token: string }>('/auth/refresh', { method: 'POST', body: JSON.stringify({ refresh_token }) });
    return res;
  },

  logout: async (refresh_token: string) => {
    const res = await apiFetch<{ message: string }>('/auth/logout', { method: 'POST', body: JSON.stringify({ refresh_token }) });
    return res;
  },

  logoutAll: async () => {
    const res = await apiFetch<{ message: string }>('/auth/logout-all', { method: 'POST' });
    return res;
  },

  getMe: async () => {
    const res = await apiFetch<{ user: AuthUser }>('/auth/me');
    return res;
  },

  googleAuth: async (credential: string) => {
    const res = await apiFetch<AuthResponse | { needs_registration: true; pending_token: string; email: string; name: string; picture: string }>('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) });
    return res;
  },

  googleAuthCode: async (code: string, redirectUri: string) => {
    const res = await apiFetch<AuthResponse | { needs_registration: true; pending_token: string; email: string; name: string; picture: string }>('/auth/google/code', { method: 'POST', body: JSON.stringify({ code, redirectUri }) });
    return res;
  },
};
