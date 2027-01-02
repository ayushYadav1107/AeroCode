const queues = new Map();

/** Runs tasks with the same key one at a time, in the order they came in. */
export async function withLock(key, task) {
  const before = queues.get(key) ?? Promise.resolve();
  let release;
  const mine = new Promise((resolve) => (release = resolve));
  queues.set(key, mine);

  await before;
  try {
    return task();
  } finally {
    release();
    if (queues.get(key) === mine) queues.delete(key);
  }
}

export const openLocks = () => queues.size;
