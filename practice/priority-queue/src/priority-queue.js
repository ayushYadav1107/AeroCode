// A binary heap: the children of item i are at 2i + 1 and 2i + 2, and no child
// comes before its parent.
export class PriorityQueue {
  #heap = [];
  #added = 0;

  get size() {
    return this.#heap.length;
  }

  peek() {
    return this.#heap[0]?.value;
  }

  /** Lower numbers come out first. */
  push(value, priority) {
    this.#heap.push({ value, priority, order: this.#added });
    this.#added += 1;

    let index = this.#heap.length - 1;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (!this.#before(index, parent)) break;
      this.#swap(index, parent);
      index = parent;
    }
  }

  pop() {
    if (this.#heap.length === 0) return undefined;
    this.#swap(0, this.#heap.length - 1);
    const { value } = this.#heap.pop();
    this.#sink(0);
    return value;
  }

  #sink(index) {
    for (;;) {
      let first = index;
      for (const child of [index * 2 + 1, index * 2 + 2]) {
        if (child < this.#heap.length && this.#before(child, first)) first = child;
      }
      if (first === index) return;
      this.#swap(index, first);
      index = first;
    }
  }

  #before(a, b) {
    const left = this.#heap[a];
    const right = this.#heap[b];
    return left.priority < right.priority || (left.priority === right.priority && left.order < right.order);
  }

  #swap(a, b) {
    [this.#heap[a], this.#heap[b]] = [this.#heap[b], this.#heap[a]];
  }
}
