import type { AppNotification, NotificationTypeDefinition } from './types';

/** Override/extend this registry in the product app; no domain type is hard-coded in the UI. */
export const notificationTypes: Record<string, NotificationTypeDefinition> = {
  message: {
    category: 'messages',
    label: 'Tin nhắn',
    href: (item) => item.referenceId ? `/messages/${item.referenceId}` : '/messages',
  },
  follow: { category: 'activity', label: 'Theo dõi' },
  comment: { category: 'activity', label: 'Bình luận' },
  review: { category: 'activity', label: 'Đánh giá' },
  system: { category: 'system', label: 'Hệ thống' },
};

export function definitionFor(type: string): NotificationTypeDefinition {
  return notificationTypes[type] ?? { category: 'system', label: type || 'Hệ thống' };
}

export function notificationHref(item: AppNotification): string | undefined {
  return definitionFor(item.type).href?.(item);
}
