import { definitionFor, notificationHref } from '../../config';
import type { AppNotification } from '../../types';

interface Props {
  notification: AppNotification;
  onRead: (id: string) => void;
  onDelete: (id: string) => void;
}

function relativeTime(value: string): string {
  const elapsed = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(elapsed) || elapsed < 0) return new Date(value).toLocaleString('vi-VN');
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return new Date(value).toLocaleDateString('vi-VN');
}

export default function NotificationItem({ notification, onRead, onDelete }: Props) {
  const definition = definitionFor(notification.type);
  const href = notificationHref(notification);
  const body = (
    <>
      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-slate-100">
        {notification.actor.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={notification.actor.avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : <span className="flex h-full items-center justify-center font-semibold text-slate-500">{(notification.actor.name ?? definition.label).slice(0, 1).toUpperCase()}</span>}
      </div>
      <div className="min-w-0 flex-1 text-left">
        <p className={`text-sm ${notification.readAt ? 'text-slate-600' : 'font-semibold text-slate-900'}`}>
          {notification.actor.name && <span>{notification.actor.name}: </span>}{notification.content || definition.label}
        </p>
        <p className="mt-1 text-xs text-slate-400">{definition.label} · {relativeTime(notification.createdAt)}</p>
      </div>
      {!notification.readAt && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-primary-600" aria-label="Chưa đọc" />}
    </>
  );

  return (
    <article className={`flex items-start gap-3 border-b border-slate-100 px-4 py-4 ${notification.readAt ? 'bg-white' : 'bg-primary-50/40'}`}>
      {href ? (
        <a href={href} onClick={() => onRead(notification.id)} className="flex min-w-0 flex-1 items-start gap-3">{body}</a>
      ) : (
        <button type="button" onClick={() => onRead(notification.id)} className="flex min-w-0 flex-1 items-start gap-3">{body}</button>
      )}
      <button type="button" onClick={() => onDelete(notification.id)} className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Xóa thông báo">Xóa</button>
    </article>
  );
}
