import assert from "node:assert/strict";
import test from "node:test";
import { addItem, checkout, removeItem } from "../src/cart.js";

const tea = { id: "tea", price: 1_250 };
const mug = { id: "mug", price: 899 };

test("adds new items and counts repeats", () => {
  const cart = addItem(addItem(addItem([], tea), mug), tea, 2);
  assert.deepEqual(cart.map((line) => [line.id, line.quantity]), [["tea", 3], ["mug", 1]]);
});

test("never changes the old cart", () => {
  const before = addItem([], tea);
  const snapshot = structuredClone(before);
  addItem(before, tea);
  addItem(before, mug);
  removeItem(before, "tea");
  assert.deepEqual(before, snapshot);
});

test("removes an item when none are left", () => {
  const cart = addItem(addItem([], tea, 2), mug);
  assert.equal(removeItem(cart, "tea")[0].quantity, 1);
  assert.deepEqual(removeItem(cart, "tea", 2).map((line) => line.id), ["mug"]);
});

test("adds up the cart", () => {
  const { subtotal, total, tax, points } = checkout(addItem(addItem([], tea, 2), mug));
  assert.equal(subtotal, 3_399);
  assert.equal(total, 3_898);
  assert.equal(tax, 650);
  assert.equal(points, 33);
});

test("delivery is free from exactly $50", () => {
  assert.equal(checkout(addItem([], tea, 4)).delivery, 0);
  assert.equal(checkout(addItem([], { id: "x", price: 4_999 })).delivery, 499);
});

test("an empty cart costs nothing", () => {
  assert.equal(checkout([]).total, 0);
});

test("takes a percentage off, rounded to the nearest cent", () => {
  const result = checkout(addItem([], mug), { percent: 15 });
  assert.equal(result.discount, 135);
  assert.equal(result.total, 764 + 499);
});

test("a coupon needs its minimum spend", () => {
  const coupon = { amount: 500, minimum: 2_500 };
  assert.equal(checkout(addItem([], tea, 2), coupon).discount, 500);
  assert.equal(checkout(addItem([], tea), coupon).discount, 0);
});

test("a big coupon can't make the total negative", () => {
  const result = checkout(addItem([], mug), { amount: 5_000 });
  assert.equal(result.discount, 899);
  assert.equal(result.total, 499);
});
