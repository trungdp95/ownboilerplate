import { onDomainEvent } from '../../core/events/domainEvents.js';
import { logEvent } from './services/auditService.js';

export function registerAuditEventHandlers() {
  onDomainEvent('audit.recorded', (event) => logEvent(
    event.actorId,
    event.action,
    event.details,
  ));
}
