import test from 'node:test';
import assert from 'node:assert/strict';

import { emitDomainEvent, onDomainEvent } from '../../src/core/events/domainEvents.js';

test('delivers a domain event to registered adapters', async () => {
  const received = [];
  onDomainEvent('test.delivered', async (payload) => received.push(payload));

  await emitDomainEvent('test.delivered', { id: 'evt_1' });

  assert.deepEqual(received, [{ id: 'evt_1' }]);
});

test('isolates a failing adapter from subsequent adapters', async () => {
  let delivered = false;
  onDomainEvent('test.resilient', async () => {
    throw new Error('expected adapter failure');
  });
  onDomainEvent('test.resilient', async () => {
    delivered = true;
  });

  await emitDomainEvent('test.resilient', {});

  assert.equal(delivered, true);
});
