import { useCallback, useEffect, useMemo, useState } from 'react';
import { getSocket } from '../../../core/api/socket';
import { definitionFor } from '../config';
import { mapNotification, notificationActions } from '../actions';
import type { AppNotification, NotificationCategory } from '../types';

export function useNotifications() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<NotificationCategory>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const page = await notificationActions.list();
      setItems(page.notifications);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể tải thông báo.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    let socket: Awaited<ReturnType<typeof getSocket>> = null;
    let cancelled = false;
    const onNew = (raw: Parameters<typeof mapNotification>[0]) => setItems((current) => [mapNotification(raw), ...current]);

    void getSocket().then((instance) => {
      if (cancelled || !instance) return;
      socket = instance;
      socket.on('notification:new', onNew);
    });

    return () => {
      cancelled = true;
      socket?.off('notification:new', onNew);
    };
  }, []);

  const mutateOptimistically = useCallback(async (next: AppNotification[], action: () => Promise<void>) => {
    const previous = items;
    setItems(next);
    try { await action(); setError(null); }
    catch (cause) { setItems(previous); setError(cause instanceof Error ? cause.message : 'Thao tác thất bại.'); }
  }, [items]);

  const markRead = (id: string) => {
    const item = items.find((entry) => entry.id === id);
    if (!item || item.readAt) return;
    void mutateOptimistically(items.map((entry) => entry.id === id ? { ...entry, readAt: new Date().toISOString() } : entry), () => notificationActions.markRead(id));
  };
  const markAllRead = () => void mutateOptimistically(items.map((entry) => ({ ...entry, readAt: entry.readAt ?? new Date().toISOString() })), notificationActions.markAllRead);
  const remove = (id: string) => void mutateOptimistically(items.filter((entry) => entry.id !== id), () => notificationActions.remove(id));

  const counts = useMemo(() => ({
    all: items.length,
    unread: items.filter((item) => !item.readAt).length,
    activity: items.filter((item) => definitionFor(item.type).category === 'activity').length,
    messages: items.filter((item) => definitionFor(item.type).category === 'messages').length,
    system: items.filter((item) => definitionFor(item.type).category === 'system').length,
  }), [items]);
  const filtered = useMemo(() => items.filter((item) => filter === 'all' || (filter === 'unread' ? !item.readAt : definitionFor(item.type).category === filter)), [filter, items]);

  return { filtered, filter, setFilter, counts, loading, error, reload: load, markRead, markAllRead, remove };
}
