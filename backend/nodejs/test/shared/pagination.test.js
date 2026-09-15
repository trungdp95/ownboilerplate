import test from 'node:test';
import assert from 'node:assert/strict';

import { decodeCursorFilter, encodeItemCursor, parsePaging } from '../../src/shared/helpers/pagination.js';

test('clamps offset paging with JavaScript parseInt semantics', () => {
  assert.deepEqual(parsePaging({ page: ' 3items', limit: '999' }), {
    page: 3, limit: 50, offset: 100,
  });
});

test('round-trips an opaque cursor', () => {
  const cursor = encodeItemCursor({ id: 'item_1', created_at: '2026-01-02T03:04:05.678Z' });
  assert.deepEqual(decodeCursorFilter(cursor), {
    timestamp: '2026-01-02T03:04:05.678Z', id: 'item_1',
  });
});
