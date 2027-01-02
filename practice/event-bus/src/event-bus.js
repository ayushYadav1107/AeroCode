export function createBus({ onError = () => {} } = {}) {
  let listeners = [];

  const fits = (pattern, event) =>
    pattern === "*" ||
    pattern === event ||
    (pattern.endsWith(".*") && event.startsWith(pattern.slice(0, -1)));

  function on(pattern, run, { once = false } = {}) {
    const listener = { pattern, run, once };
    listeners = [...listeners, listener];
    return () => {
      listeners = listeners.filter((other) => other !== listener);
    };
  }

  return {
    on,

    once(pattern, run) {
      return on(pattern, run, { once: true });
    },

    /** Returns how many listeners heard the event. */
    emit(event, data) {
      const heard = listeners.filter((listener) => fits(listener.pattern, event));
      listeners = listeners.filter((listener) => !listener.once || !heard.includes(listener));

      for (const listener of heard) {
        try {
          listener.run(data, event);
        } catch (error) {
          // One broken listener must not stop the others.
          onError(error, event);
        }
      }

      return heard.length;
    },

    count: () => listeners.length,
  };
}
