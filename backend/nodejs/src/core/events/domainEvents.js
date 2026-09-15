const handlers = new Map();

/** Register an infrastructure adapter for a domain event at composition time. */
export function onDomainEvent(name, handler) {
  const listeners = handlers.get(name) ?? [];
  listeners.push(handler);
  handlers.set(name, listeners);
}

/**
 * Deliver an event without coupling the emitting feature to another feature.
 * Adapter failures are isolated: audit/notification side effects must not
 * undo the completed business operation that emitted them.
 */
export async function emitDomainEvent(name, payload) {
  const listeners = handlers.get(name) ?? [];
  await Promise.all(listeners.map(async (handler) => {
    try {
      await handler(payload);
    } catch (error) {
      console.error(`[events] ${name} handler failed:`, error.message);
    }
  }));
}
