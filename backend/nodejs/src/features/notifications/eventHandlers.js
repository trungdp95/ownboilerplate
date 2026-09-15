import { onDomainEvent } from '../../core/events/domainEvents.js';
import { createNotification } from './services/notificationService.js';

export function registerNotificationEventHandlers() {
  onDomainEvent('notification.requested', (event) => createNotification(
    event.userId,
    event.actorId,
    event.type,
    event.referenceId,
    event.content,
    event.options,
  ));
}
