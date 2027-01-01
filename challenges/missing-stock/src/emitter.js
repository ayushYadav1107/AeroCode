export class Emitter {
  #events = new Map();

  #listenersFor(event) {
    if (!this.#events.has(event)) this.#events.set(event, []);
    return this.#events.get(event);
  }

  on(event, listener) {
    this.#listenersFor(event).push(listener);
  }

  once(event, listener) {
    const wrapped = (...args) => {
      this.off(event, wrapped);
      listener(...args);
    };
    this.on(event, wrapped);
  }

  off(event, listener) {
    const listeners = this.#listenersFor(event);
    const index = listeners.indexOf(listener);
    if (index !== -1) listeners.splice(index, 1);
  }

  emit(event, ...args) {
    for (const listener of this.#listenersFor(event)) {
      listener(...args);
    }
  }
}
