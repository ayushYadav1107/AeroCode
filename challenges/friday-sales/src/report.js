import { dayIn } from "./days.js";

/** Totals per day, oldest first. */
export function salesPerDay(shop, sales) {
  const totals = new Map();

  for (const sale of sales) {
    const day = new Date(sale.time).toISOString().slice(0, 10);
    totals.set(day, (totals.get(day) ?? 0) + sale.amount);
  }

  return [...totals].sort(([a], [b]) => a.localeCompare(b));
}

export function title(shop, from, to) {
  return `${shop.name}: ${dayIn(shop.timeZone, from)} to ${dayIn(shop.timeZone, to)}`;
}
