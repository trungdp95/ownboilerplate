'use client';

import { useFcmForegroundListener } from '../hooks/useFcmForegroundListener';
import { useFcmRegistration } from '../hooks/useFcmRegistration';

export default function NotificationRuntime() {
  useFcmRegistration();
  useFcmForegroundListener();
  return null;
}
