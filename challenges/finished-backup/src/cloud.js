/** A stand-in for the real cloud. `delay` is how long an upload takes. */
export function createCloud({ delay = 5, offline = false } = {}) {
  const stored = new Map();

  return {
    async upload(file) {
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (offline) throw new Error("No internet connection");
      stored.set(file.name, file.content);
    },

    names: () => [...stored.keys()].sort(),
  };
}
