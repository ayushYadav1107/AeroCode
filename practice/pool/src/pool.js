/** `open` makes a connection that has a `close()`. Opening one is slow, so they are kept for a while. */
export function createPool({ open, max = 2, idleMs = 1000 }) {
  const idle = [];
  const waiting = [];
  let total = 0;

  function closeIdle(entry) {
    idle.splice(idle.indexOf(entry), 1);
    total -= 1;
    entry.connection.close();
  }

  async function acquire() {
    const entry = idle.pop();
    if (entry) {
      clearTimeout(entry.timer);
      return entry.connection;
    }
    if (total >= max) return new Promise((resolve) => waiting.push(resolve));

    total += 1;
    try {
      return await open();
    } catch (error) {
      total -= 1;
      // There is room again, so the next in line can try.
      if (waiting.length > 0) waiting.shift()(acquire());
      throw error;
    }
  }

  function release(connection) {
    if (waiting.length > 0) {
      waiting.shift()(connection);
      return;
    }
    const entry = { connection };
    entry.timer = setTimeout(closeIdle, idleMs, entry);
    idle.push(entry);
  }

  /** Runs `work` with a connection and always takes it back. */
  async function use(work) {
    const connection = await acquire();
    try {
      return await work(connection);
    } finally {
      release(connection);
    }
  }

  return { use, stats: () => ({ total, idle: idle.length, waiting: waiting.length }) };
}
