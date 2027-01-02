import assert from "node:assert/strict";
import test from "node:test";
import { convert } from "../src/prices.js";
import { createRates } from "../src/rates.js";

function setup() {
  let time = 0;
  const lookups = [];
  const fetchRate = async (from, to) => {
    lookups.push(`${from}-${to}`);
    return { "USD-EUR": 0.9, "EUR-USD": 1.1, "USD-INR": 88 }[`${from}-${to}`];
  };
  const rates = createRates(fetchRate, { keepFor: 1_000, now: () => time });
  return { rates, lookups, pass: (ms) => void (time += ms) };
}

test("converts prices", async () => {
  const { rates } = setup();
  assert.deepEqual(await convert([10, 24.99], "USD", "EUR", rates), [9, 22.49]);
});

test("the same currency needs no lookup", async () => {
  const { rates, lookups } = setup();
  assert.deepEqual(await convert([5], "USD", "USD", rates), [5]);
  assert.deepEqual(lookups, []);
});

test("keeps different currencies and directions apart", async () => {
  const { rates } = setup();
  assert.equal(await rates.get("USD", "EUR"), 0.9);
  assert.equal(await rates.get("EUR", "USD"), 1.1);
  assert.equal(await rates.get("USD", "INR"), 88);
});

test("looks up each rate only once", async () => {
  const { rates, lookups } = setup();
  await convert([1, 2, 3, 4, 5], "USD", "EUR", rates);
  assert.deepEqual(lookups, ["USD-EUR"]);
});

test("the cache doesn't grow when the same rate is used again", async () => {
  const { rates } = setup();
  await convert([1, 2, 3], "USD", "INR", rates);
  assert.equal(rates.size(), 1);
});

test("asks again once a rate is too old", async () => {
  const { rates, lookups, pass } = setup();
  await rates.get("USD", "EUR");
  pass(1_000);
  await rates.get("USD", "EUR");
  assert.equal(lookups.length, 2);
});
