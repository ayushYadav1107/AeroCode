/** Remembers each rate for an hour. `fetchRate` costs money every time it's called. */
export function createRates(fetchRate, { keepFor = 3_600_000, now = Date.now } = {}) {
  const cache = new Map();

  return {
    async get(from, to) {
      if (from === to) return 1;

      const key = { from, to };
      const known = cache.get(key);
      if (known && now() - known.time < keepFor) return known.rate;

      const rate = await fetchRate(from, to);
      cache.set(key, { rate, time: now() });
      return rate;
    },

    size: () => cache.size,
  };
}
