export function createCache(load, { keepFor, now = Date.now }) {
  const entries = new Map();
  const loading = new Map();

  async function fetchFresh(key) {
    try {
      const value = await load(key);
      entries.set(key, { value, expires: now() + keepFor });
      return value;
    } finally {
      // Also after a failure, or the next caller would wait for a request that is over.
      loading.delete(key);
    }
  }

  return {
    async get(key) {
      const entry = entries.get(key);
      if (entry && now() < entry.expires) return entry.value;

      if (!loading.has(key)) loading.set(key, fetchFresh(key));
      return loading.get(key);
    },

    /** Call this after changing the data, so nobody sees the old version. */
    forget(key) {
      entries.delete(key);
    },

    removeExpired() {
      let removed = 0;
      for (const [key, entry] of entries) {
        if (now() < entry.expires) continue;
        entries.delete(key);
        removed += 1;
      }
      return removed;
    },
  };
}
