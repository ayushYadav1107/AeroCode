import { formatPrice, parsePrice } from "./money.js";

export function cheapestFirst(products) {
  return [...products].sort((a, b) => {
    const left = parsePrice(a.price);
    const right = parsePrice(b.price);

    if (left === right) return a.name.localeCompare(b.name);
    return left < right ? -1 : 1;
  });
}

export function underBudget(products, budget) {
  return products.filter((product) => parsePrice(product.price) <= budget);
}

export function label(product) {
  return `${product.name} (${formatPrice(parsePrice(product.price))})`;
}
