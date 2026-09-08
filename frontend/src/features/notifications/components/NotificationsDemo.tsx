'use client';

import { useMemo, useState } from 'react';
import NotificationFilterBar from './ui/NotificationFilterBar';
import NotificationList from './ui/NotificationList';
import { definitionFor } from '../config';
import type { AppNotification, NotificationCategory } from '../types';

const initialItems: AppNotification[] = [
  { id: 'demo-1', type: 'message', referenceId: 'conversation-1', content: 'đã gửi cho bạn một tin nhắn mới.', readAt: null, createdAt: new Date().toISOString(), actor: { id: '1', name: 'Nguyễn An', avatarUrl: null } },
  { id: 'demo-2', type: 'follow', referenceId: null, content: 'đã bắt đầu theo dõi bạn.', readAt: null, createdAt: new Date(Date.now() - 3_600_000).toISOString(), actor: { id: '2', name: 'Trần Bình', avatarUrl: null } },
  { id: 'demo-3', type: 'system', referenceId: null, content: 'Hồ sơ của bạn đã được cập nhật.', readAt: new Date().toISOString(), createdAt: new Date(Date.now() - 86_400_000).toISOString(), actor: { id: null, name: null, avatarUrl: null } },
];

export default function NotificationsDemo() {
  const [items, setItems] = useState(initialItems);
  const [filter, setFilter] = useState<NotificationCategory>('all');
  const counts = useMemo(() => ({
    all: items.length,
    unread: items.filter((item) => !item.readAt).length,
    activity: items.filter((item) => definitionFor(item.type).category === 'activity').length,
    messages: items.filter((item) => definitionFor(item.type).category === 'messages').length,
    system: items.filter((item) => definitionFor(item.type).category === 'system').length,
  }), [items]);
  const filtered = items.filter((item) => filter === 'all' || (filter === 'unread' ? !item.readAt : definitionFor(item.type).category === filter));
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between px-5 py-4"><div><h1 className="text-xl font-bold">Thông báo · Demo</h1><p className="text-sm text-slate-500">Không cần backend hoặc đăng nhập</p></div><button onClick={() => setItems(initialItems)} className="text-sm font-semibold text-primary-700">Đặt lại</button></header>
      <NotificationFilterBar active={filter} counts={counts} onChange={setFilter} />
      <NotificationList items={filtered} loading={false} error={null} onRetry={() => {}} onRead={(id) => setItems((all) => all.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item))} onDelete={(id) => setItems((all) => all.filter((item) => item.id !== id))} />
    </section>
  );
}
