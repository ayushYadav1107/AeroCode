/** Shortens text to `max` characters, counting the … at the end. */
export function shorten(text, max) {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function tidy(text) {
  return text.trim().replace(/\s+/g, " ");
}
