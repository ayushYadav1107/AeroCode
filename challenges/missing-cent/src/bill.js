import { split } from "./split.js";

const dollars = (cents) => `$${(cents / 100).toFixed(2)}`;

export function billFor(names, cents) {
  const shares = split(cents, names.length);
  return names.map((name, index) => `${name} pays ${dollars(shares[index])}`);
}
