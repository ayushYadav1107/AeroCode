/**
 * Where the first item from `time` onwards is, in a list sorted by time.
 * Halves the list each round, because there can be millions of items.
 */
export function firstFrom(items, time) {
  let low = 0;
  let high = items.length;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (items[middle].time <= time) low = middle + 1;
    else high = middle;
  }

  return low;
}
