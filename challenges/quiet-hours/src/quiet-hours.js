/** Hours are whole numbers from 0 to 23. The end hour itself isn't quiet any more. */
export function isQuiet(hour, { from, to }) {
  return hour >= from && hour < to;
}

export function parseRange(text) {
  const [from, to] = text.split("-").map((time) => Number(time.split(":")[0]));
  return { from, to };
}
