import assert from "node:assert/strict";
import test from "node:test";
import { exportDay } from "../src/export.js";

const DAY = 86_400;
const MONDAY = 10 * DAY;
const order = (id, time, amount = 10) => ({ id, time, amount });

test("exports the orders placed during the day", () => {
  const orders = [order("a", MONDAY - 50), order("b", MONDAY + 1), order("c", MONDAY + 900, 25), order("d", MONDAY + DAY + 5)];
  assert.deepEqual(exportDay(orders, MONDAY), { ids: ["b", "c"], total: 35 });
});

test("a day without orders is empty", () => {
  assert.deepEqual(exportDay([order("a", MONDAY - 50)], MONDAY), { ids: [], total: 0 });
  assert.deepEqual(exportDay([], MONDAY), { ids: [], total: 0 });
});

test("includes an order placed exactly at midnight", () => {
  const orders = [order("a", MONDAY - 1), order("b", MONDAY), order("c", MONDAY + 60)];
  assert.deepEqual(exportDay(orders, MONDAY).ids, ["b", "c"]);
});

test("includes every order placed at the same moment", () => {
  const orders = ["a", "b", "c", "d", "e"].map((id) => order(id, MONDAY));
  assert.deepEqual(exportDay(orders, MONDAY).ids, ["a", "b", "c", "d", "e"]);
});

test("every order lands in exactly one day", () => {
  const orders = Array.from({ length: 50 }, (_, i) => order(`o${i}`, MONDAY + Math.floor(i / 2) * (DAY / 8)));
  const days = Array.from({ length: 5 }, (_, i) => exportDay(orders, MONDAY + i * DAY).ids);
  assert.deepEqual(days.flat(), orders.map(({ id }) => id));
  assert.equal(days[0].length, 16);
});
