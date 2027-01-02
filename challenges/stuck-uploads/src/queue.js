// Runs at most `limit` tasks at the same time. The rest wait their turn.
export function createQueue(limit) {
  const waiting = [];
  let active = 0;

  async function startNext() {
    if (active >= limit || waiting.length === 0) return;

    const { task, resolve, reject } = waiting.shift();
    active += 1;

    try {
      const value = await task();
      active -= 1;
      resolve(value);
    } catch (error) {
      reject(error);
    }

    startNext();
  }

  return {
    add(task) {
      return new Promise((resolve, reject) => {
        waiting.push({ task, resolve, reject });
        startNext();
      });
    },
  };
}
