/**
 * Server-side In-Memory TTL Cache ringan (tanpa dependensi eksternal).
 * Cocok untuk arsitektur single-instance (Render Free Tier) pada endpoint
 * dengan query agregasi atau data katalog publik yang jarang berubah.
 */

const MAX_ENTRIES = 500;
const store = new Map();

function get(key) {
  const entry = store.get(key);
  if (!entry) return undefined;

  if (Date.now() >= entry.expiresAt) {
    store.delete(key);
    return undefined;
  }

  return entry.value;
}

function set(key, value, ttlMs = 60 * 1000) {
  if (store.size >= MAX_ENTRIES && !store.has(key)) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) {
      store.delete(oldestKey);
    }
  }

  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

function del(key) {
  store.delete(key);
}

function invalidatePrefix(prefix) {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

function clear() {
  store.clear();
}

function invalidateCatalogCache() {
  invalidatePrefix('public:items:');
  del('items:categories');
}

function invalidateInsightCache() {
  invalidatePrefix('insights:');
}

module.exports = {
  get,
  set,
  del,
  invalidatePrefix,
  clear,
  invalidateCatalogCache,
  invalidateInsightCache,
};
