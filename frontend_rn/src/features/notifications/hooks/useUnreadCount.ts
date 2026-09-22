import { useCallback, useEffect, useState } from 'react';
import { getSocket } from '../../../core/api/socket';
import { notificationActions } from '../actions';

export function useUnreadCount() {
  const [count, setCount] = useState(0);
  const refresh = useCallback(async () => {
    try { setCount(await notificationActions.unreadCount()); } catch { setCount(0); }
  }, []);

  useEffect(() => {
    void refresh();
    let socket: Awaited<ReturnType<typeof getSocket>> = null;
    let cancelled = false;
    const increment = () => setCount((value) => value + 1);

    void getSocket().then((instance) => {
      if (cancelled || !instance) return;
      socket = instance;
      socket.on('notification:new', increment);
    });

    return () => {
      cancelled = true;
      socket?.off('notification:new', increment);
    };
  }, [refresh]);

  return { count, refresh, setCount };
}
