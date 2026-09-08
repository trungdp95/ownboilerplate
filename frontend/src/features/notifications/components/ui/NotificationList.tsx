import type { AppNotification } from '../../types';
import NotificationItem from './NotificationItem';

interface Props {
  items: AppNotification[];
  loading: boolean;
  error: string | null;
  onRead: (id: string) => void;
  onDelete: (id: string) => void;
  onRetry: () => void;
}

export default function NotificationList({ items, loading, error, onRead, onDelete, onRetry }: Props) {
  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Đang tải thông báo…</div>;
  if (error && items.length === 0) return (
    <div className="p-8 text-center"><p className="text-sm text-red-600">{error}</p><button onClick={onRetry} className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white">Thử lại</button></div>
  );
  if (items.length === 0) return <div className="p-12 text-center text-sm text-slate-500">Không có thông báo trong nhóm này.</div>;
  return <div>{items.map((item) => <NotificationItem key={item.id} notification={item} onRead={onRead} onDelete={onDelete} />)}</div>;
}
