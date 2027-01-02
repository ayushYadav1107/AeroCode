// A Map remembers insertion order, so the first key is always the one that
// was used longest ago.
export class LruCache {
  #entries = new Map();

  constructor(limit, { onDrop = () => {} } = {}) {
    if (limit < 1) throw new RangeError("The limit must be at least 1");
    this.limit = limit;
    this.onDrop = onDrop;
  }

  get size() {
    return this.#entries.size;
  }

  has(key) {
    return this.#entries.has(key);
  }

  get(key) {
    if (!this.#entries.has(key)) return undefined;
    const value = this.#entries.get(key);
    this.#entries.delete(key);
    this.#entries.set(key, value);
    return value;
  }

  set(key, value) {
    this.#entries.delete(key);
    this.#entries.set(key, value);

    if (this.#entries.size > this.limit) {
      const [oldestKey, oldestValue] = this.#entries.entries().next().value;
      this.#entries.delete(oldestKey);
      this.onDrop(oldestKey, oldestValue);
    }
  }

  keys() {
    return [...this.#entries.keys()];
  }
}
