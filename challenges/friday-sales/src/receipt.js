import { dayIn } from "./days.js";

export function receipt(shop, sale) {
  return `${shop.name}, ${dayIn(shop.timeZone, sale.time)}: $${sale.amount.toFixed(2)}`;
}
