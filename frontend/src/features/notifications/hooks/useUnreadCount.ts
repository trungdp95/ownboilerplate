'use client';

import { useCallback, useEffect, useState } from 'react';
import { getSocket } from '@/core/api/socket';
import { notificationActions } from '../actions';

export function useUnreadCount() {
  const [count, setCount] = useState(0);
  const refresh = useCallback(async () => {
    try { setCount(await notificationActions.unreadCount()); } catch { setCount(0); }
  }, []);

  useEffect(() => {
    void refresh();
    const socket = getSocket();
    const increment = () => setCount((value) => value + 1);
    socket?.on('notification:new', increment);
    return () => { socket?.off('notification:new', increment); };
  }, [refresh]);

  return { count, refresh, setCount };
}
