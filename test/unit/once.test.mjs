// One promise per key: made once, kept while it holds, dropped when it rejected.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oncePerKey } from '../../dist/once.js';

test('a key is made once and shared', async () => {
  const cache = new Map();
  let made = 0;
  const make = async () => ++made;
  assert.equal(await oncePerKey(cache, 'a', make), 1);
  assert.equal(await oncePerKey(cache, 'a', make), 1);
  assert.equal(await oncePerKey(cache, 'b', make), 2);
  assert.equal(oncePerKey(cache, 'a', make), oncePerKey(cache, 'a', make));
});

test('a rejected one is dropped, so the next call tries again', async () => {
  const cache = new Map();
  let attempt = 0;
  const make = async () => {
    if (++attempt === 1) throw new Error('the load failed');
    return 'loaded';
  };
  await assert.rejects(oncePerKey(cache, 'a', make), /the load failed/);
  assert.equal(cache.has('a'), false);
  assert.equal(await oncePerKey(cache, 'a', make), 'loaded');
  assert.equal(attempt, 2);
});

test('a promise that rejects late does not drop the one that replaced it', async () => {
  const cache = new Map();
  let fail;
  const old = oncePerKey(cache, 'a', () => new Promise((_resolve, reject) => { fail = reject; }));
  cache.clear();
  const current = oncePerKey(cache, 'a', async () => 'new');
  fail(new Error('the old one failed'));
  await assert.rejects(old, /the old one failed/);
  assert.equal(cache.get('a'), current);
  assert.equal(await oncePerKey(cache, 'a', async () => 'never made'), 'new');
});
