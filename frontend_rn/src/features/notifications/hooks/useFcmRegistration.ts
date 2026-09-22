import { useEffect } from 'react';
import { getToken } from '../../../core/utils/auth';
import { getFcmToken } from '../../../core/config/firebase';
import { setItem } from '../../../core/storage/secureStorage';
import { notificationActions } from '../actions';

export async function registerFcmToken(): Promise<void> {
  if (!(await getToken())) return;
  try {
    const token = await getFcmToken();
    if (!token) return;
    await notificationActions.registerDevice(token);
    await setItem('boilerplate_fcm_token', token);
  } catch { /* Push is an optional capability. */ }
}

export function useFcmRegistration(): void {
  useEffect(() => { void registerFcmToken(); }, []);
}
