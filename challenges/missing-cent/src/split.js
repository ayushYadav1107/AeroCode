/** Splits an amount in cents into one share per person. */
export function split(cents, people) {
  if (!Number.isInteger(people) || people < 1) throw new RangeError("Someone has to pay");

  const share = Math.floor(cents / people);
  return Array.from({ length: people }, () => share);
}
