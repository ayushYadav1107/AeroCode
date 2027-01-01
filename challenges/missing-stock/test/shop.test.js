import assert from "node:assert/strict";
import test from "node:test";
import { Emitter } from "../src/emitter.js";
import { openShop } from "../src/shop.js";

const order = (customer, quantity) => ({ customer, item: "lamp", quantity });

test("welcomes only the first customer", () => {
  const shop = openShop({ lamp: 10 });
  shop.pay(order("Ana", 1));
  shop.pay(order("Ben", 1));

  const welcomes = shop.messages.filter((message) => message.startsWith("Welcome"));
  assert.deepEqual(welcomes, ["Welcome to our first customer, Ana!"]);
});

test("sends every customer a receipt", () => {
  const shop = openShop({ lamp: 10 });
  shop.pay(order("Ana", 1));
  shop.pay(order("Ben", 2));

  const receipts = shop.messages.filter((message) => message.startsWith("Receipt"));
  assert.deepEqual(receipts, ["Receipt for Ana: 1 x lamp", "Receipt for Ben: 2 x lamp"]);
});

test("takes the first order out of stock", () => {
  const shop = openShop({ lamp: 10 });
  shop.pay(order("Ana", 3));
  assert.equal(shop.stock.lamp, 7);
});

test("takes every order out of stock", () => {
  const shop = openShop({ lamp: 10 });
  shop.pay(order("Ana", 3));
  shop.pay(order("Ben", 2));
  assert.equal(shop.stock.lamp, 5);
});

test("stops calling a listener after off()", () => {
  const events = new Emitter();
  const calls = [];
  const listener = () => calls.push("called");

  events.on("paid", listener);
  events.emit("paid");
  events.off("paid", listener);
  events.emit("paid");

  assert.equal(calls.length, 1);
});
