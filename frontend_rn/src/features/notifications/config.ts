import type { AppNotification, NotificationTypeDefinition } from './types';

/** Override/extend this registry in the product app; no domain type is hard-coded in the UI. */
export const notificationTypes: Record<string, NotificationTypeDefinition> = {
  message: {
    category: 'messages',
    label: 'Tin nhắn',
    route: (item) => item.referenceId ? { name: 'Conversation', params: { id: item.referenceId } } : { name: 'Messages' },
  },
  follow: { category: 'activity', label: 'Theo dõi' },
  comment: { category: 'activity', label: 'Bình luận' },
  review: { category: 'activity', label: 'Đánh giá' },
  system: { category: 'system', label: 'Hệ thống' },
};

export function definitionFor(type: string): NotificationTypeDefinition {
  return notificationTypes[type] ?? { category: 'system', label: type || 'Hệ thống' };
}

export function notificationRoute(item: AppNotification): { name: string; params?: Record<string, unknown> } | undefined {
  return definitionFor(item.type).route?.(item);
}
