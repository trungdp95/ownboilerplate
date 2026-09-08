'use client';

import { useEffect } from 'react';
import { listenForegroundMessages } from '@/core/config/firebase';

export function useFcmForegroundListener(): void {
  useEffect(() => {
    let unsubscribe = () => {};
    let cancelled = false;
    void listenForegroundMessages((payload) => {
      const title = payload.notification?.title ?? payload.data?.title;
      const body = payload.notification?.body ?? payload.data?.body;
      if (!title || Notification.permission !== 'granted') return;
      const notification = new Notification(title, { body, data: payload.data });
      notification.onclick = () => {
        window.focus();
        const link = payload.data?.link;
        if (link) window.location.assign(link);
      };
    }).then((cleanup) => { if (cancelled) cleanup(); else unsubscribe = cleanup; });
    return () => { cancelled = true; unsubscribe(); };
  }, []);
}
