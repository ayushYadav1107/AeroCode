/** 100, 200, 400 and so on, but never more than `longest`. */
export function delayFor(attempt, { first = 100, longest = 2_000 } = {}) {
  return Math.min(first * 2 ** (attempt - 1), longest);
}

export class GaveUp extends Error {
  constructor(attempts, cause) {
    super(`Gave up after ${attempts} attempts: ${cause.message}`, { cause });
    this.attempts = attempts;
  }
}

/** `wait` is passed in so tests don't have to sleep. */
export async function retry(task, { attempts = 3, wait, shouldRetry = () => true, ...delays }) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await task(attempt);
    } catch (error) {
      lastError = error;
      if (!shouldRetry(error)) throw error;
      if (attempt < attempts) await wait(delayFor(attempt, delays));
    }
  }

  throw new GaveUp(attempts, lastError);
}
