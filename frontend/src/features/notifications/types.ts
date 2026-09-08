export type NotificationCategory = 'all' | 'unread' | 'activity' | 'messages' | 'system';

export interface AppNotification {
  id: string;
  type: string;
  referenceId: string | null;
  content: string;
  readAt: string | null;
  createdAt: string;
  actor: {
    id: string | null;
    name: string | null;
    avatarUrl: string | null;
  };
}

export interface NotificationPage {
  notifications: AppNotification[];
  unreadCount: number;
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface NotificationTypeDefinition {
  category: Exclude<NotificationCategory, 'all' | 'unread'>;
  label: string;
  href?: (notification: AppNotification) => string | undefined;
}
