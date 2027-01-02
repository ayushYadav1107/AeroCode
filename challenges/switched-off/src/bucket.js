/** Puts text into one of 100 buckets. The same text always lands in the same one. */
export function bucketFor(text) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)) % 1_000_003;
  return hash % 100;
}
