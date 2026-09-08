'use client';

import NotificationFilterBar from './ui/NotificationFilterBar';
import NotificationList from './ui/NotificationList';
import { useNotifications } from '../hooks/useNotifications';

export default function NotificationsPanel() {
  const state = useNotifications();
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between gap-4 px-5 py-4">
        <div><h1 className="text-xl font-bold">Thông báo</h1><p className="text-sm text-slate-500">{state.counts.unread} thông báo chưa đọc</p></div>
        {state.counts.unread > 0 && <button type="button" onClick={state.markAllRead} className="rounded-lg px-3 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50">Đọc tất cả</button>}
      </header>
      {state.error && state.filtered.length > 0 && <p className="mx-4 mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <NotificationFilterBar active={state.filter} counts={state.counts} onChange={state.setFilter} />
      <NotificationList items={state.filtered} loading={state.loading} error={state.error} onRead={state.markRead} onDelete={state.remove} onRetry={state.reload} />
    </section>
  );
}
