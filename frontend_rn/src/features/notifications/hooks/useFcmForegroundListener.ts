import { useEffect } from 'react';
import { listenForegroundMessages } from '../../../core/config/firebase';

/**
 * The Next.js source shows a browser `Notification` here; RN has no such
 * global. Wire `onForegroundMessage` to a toast (`shared/components/Toast`)
 * or a local push (`expo-notifications`) once the product needs it — this
 * hook only keeps the subscription alive so no message is lost.
 */
export function useFcmForegroundListener(onForegroundMessage?: (payload: any) => void): void {
  useEffect(() => {
    let unsubscribe = () => {};
    let cancelled = false;
    void listenForegroundMessages((payload) => {
      onForegroundMessage?.(payload);
    }).then((cleanup) => { if (cancelled) cleanup(); else unsubscribe = cleanup; });
    return () => { cancelled = true; unsubscribe(); };
  }, [onForegroundMessage]);
}
