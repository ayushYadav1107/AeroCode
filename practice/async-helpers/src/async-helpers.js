/** Runs every job, at most `limit` at once. The results are in the order of the jobs. */
export async function runAll(jobs, limit = 2, onProgress = () => {}) {
  const results = [];
  let next = 0;
  let done = 0;

  async function worker() {
    while (next < jobs.length) {
      const index = next;
      next += 1;
      results[index] = await jobs[index]();
      done += 1;
      onProgress(done);
    }
  }

  const workers = Math.min(limit, jobs.length);
  await Promise.all(Array.from({ length: workers }, worker));
  return results;
}

/** Only the newest call gets its answer. Older ones get undefined, however late they come back. */
export function newestOnly(load) {
  let newest = 0;
  return async (query) => {
    newest += 1;
    const mine = newest;
    const answer = await load(query);
    if (mine !== newest) return undefined;
    return answer;
  };
}

/** Calls made while one is still running share its answer. */
export function shareRunning(load) {
  let running = null;
  return async () => {
    if (running) return running;
    running = load();
    try {
      return await running;
    } finally {
      running = null;
    }
  };
}

/** Waits for a promise, but no longer than `ms`. */
export async function withTimeout(promise, ms) {
  let timer;
  const tooLate = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`No answer after ${ms} ms`)), ms);
  });
  try {
    return await Promise.race([promise, tooLate]);
  } finally {
    clearTimeout(timer);
  }
}
