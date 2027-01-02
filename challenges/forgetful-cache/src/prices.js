/** Turns a list of prices in one currency into another. */
export async function convert(prices, from, to, rates) {
  const converted = [];
  for (const price of prices) {
    const rate = await rates.get(from, to);
    converted.push(Math.round(price * rate * 100) / 100);
  }
  return converted;
}
