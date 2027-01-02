/**
 * Each visitor has a bucket of `capacity` tokens that refills at `perSecond`.
 * A request costs one token.
 */
export function createLimiter({ capacity, perSecond, now = Date.now }) {
  const buckets = new Map();

  function refill(visitor) {
    const time = now();
    const bucket = buckets.get(visitor) ?? { tokens: capacity, time };
    const earned = ((time - bucket.time) / 1000) * perSecond;

    bucket.tokens = Math.min(capacity, bucket.tokens + earned);
    bucket.time = time;
    buckets.set(visitor, bucket);
    return bucket;
  }

  return {
    allow(visitor) {
      const bucket = refill(visitor);
      if (bucket.tokens < 1) return false;
      bucket.tokens -= 1;
      return true;
    },

    /** Whole seconds until the next request would be allowed. */
    retryAfter(visitor) {
      const { tokens } = refill(visitor);
      return tokens >= 1 ? 0 : Math.ceil((1 - tokens) / perSecond);
    },

    /** Forgets visitors whose bucket is full again, so memory doesn't grow forever. */
    cleanUp() {
      for (const visitor of [...buckets.keys()]) {
        if (refill(visitor).tokens === capacity) buckets.delete(visitor);
      }
      return buckets.size;
    },
  };
}
