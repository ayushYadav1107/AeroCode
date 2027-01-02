import { firstFrom } from "./sorted.js";

const DAY = 24 * 60 * 60;

/** Times are in seconds. A day runs from midnight up to, but not including, the next one. */
export function ordersOn(orders, midnight) {
  return orders.slice(firstFrom(orders, midnight), firstFrom(orders, midnight + DAY));
}

export function exportDay(orders, midnight) {
  const found = ordersOn(orders, midnight);
  return {
    ids: found.map((order) => order.id),
    total: found.reduce((sum, order) => sum + order.amount, 0),
  };
}
