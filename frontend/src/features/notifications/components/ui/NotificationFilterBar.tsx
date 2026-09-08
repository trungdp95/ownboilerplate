import type { NotificationCategory } from '../../types';

interface Props {
  active: NotificationCategory;
  counts: Record<NotificationCategory, number>;
  onChange: (filter: NotificationCategory) => void;
}

const filters: Array<{ id: NotificationCategory; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unread', label: 'Chưa đọc' },
  { id: 'activity', label: 'Tương tác' },
  { id: 'messages', label: 'Tin nhắn' },
  { id: 'system', label: 'Hệ thống' },
];

export default function NotificationFilterBar({ active, counts, onChange }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto border-b border-slate-200 px-4" aria-label="Lọc thông báo">
      {filters.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={active === id}
          className={`whitespace-nowrap border-b-2 px-2 py-3 text-sm font-medium ${active === id ? 'border-primary-600 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          {label} <span className="text-xs">({counts[id]})</span>
        </button>
      ))}
    </div>
  );
}
