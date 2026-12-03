const test = require('node:test');
const assert = require('node:assert/strict');

const cache = require('../src/utils/cache');

test('in-memory TTL cache', async (t) => {
  await t.test('stores, retrieves, and invalidates by prefix', () => {
    cache.clear();
    cache.set('public:items:1:20:', { data: ['a'] }, 60000);
    cache.set('public:items:2:20:', { data: ['b'] }, 60000);
    cache.set('insights:2026-11', { ok: true }, 60000);

    assert.deepEqual(cache.get('public:items:1:20:'), { data: ['a'] });
    cache.invalidateCatalogCache();

    assert.equal(cache.get('public:items:1:20:'), undefined);
    assert.equal(cache.get('public:items:2:20:'), undefined);
    assert.deepEqual(cache.get('insights:2026-11'), { ok: true });

    cache.invalidateInsightCache();
    assert.equal(cache.get('insights:2026-11'), undefined);
  });

  await t.test('expires entries after TTL', async () => {
    cache.clear();
    cache.set('temp:key', 'val', 15);
    assert.equal(cache.get('temp:key'), 'val');
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(cache.get('temp:key'), undefined);
  });
});
