/** One connection to the chat server, shared by the whole page. */
export function createConnection() {
  const listeners = { message: [], closed: [] };

  return {
    on: (event, listener) => void listeners[event].push(listener),
    off(event, listener) {
      const index = listeners[event].indexOf(listener);
      if (index !== -1) listeners[event].splice(index, 1);
    },
    receive: (event, data) => [...listeners[event]].forEach((listener) => listener(data)),
    listenerCount: (event) => listeners[event].length,
  };
}
