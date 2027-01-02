import { createQueue } from "./queue.js";

async function sendWithRetry(file, send, retries) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await send(file);
    } catch (error) {
      if (attempt >= retries) throw error;
    }
  }
}

export async function uploadAll(files, send, { parallel = 3, retries = 1 } = {}) {
  const queue = createQueue(parallel);

  const results = await Promise.allSettled(
    files.map((file) => queue.add(() => sendWithRetry(file, send, retries))),
  );

  return {
    uploaded: files.filter((_, index) => results[index].status === "fulfilled"),
    failed: files.filter((_, index) => results[index].status === "rejected"),
  };
}
