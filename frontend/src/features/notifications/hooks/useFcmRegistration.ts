'use client';

import { useEffect } from 'react';
import { getToken } from '@/core/utils/auth';
import { getFcmToken } from '@/core/config/firebase';
import { notificationActions } from '../actions';

export async function registerFcmToken(): Promise<void> {
  if (!getToken() || typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const token = await getFcmToken();
    if (!token) return;
    await notificationActions.registerDevice(token);
    localStorage.setItem('boilerplate_fcm_token', token);
  } catch { /* Push is an optional capability. */ }
}

export function useFcmRegistration(): void {
  useEffect(() => { void registerFcmToken(); }, []);
}
