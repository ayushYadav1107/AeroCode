import assert from "node:assert/strict";
import test from "node:test";
import { createCards } from "../src/cards.js";
import { openLocks } from "../src/lock.js";
import { createTill } from "../src/pay.js";

const open = (balances) => {
  const cards = createCards(balances);
  return { cards, till: createTill(cards) };
};

test("takes the money off the card", async () => {
  const { cards, till } = open({ ann: 5 });
  assert.deepEqual(await till.pay("ann", 4), { paid: true, balance: 1 });
  assert.equal(await cards.read("ann"), 1);
});

test("refuses a second payment when the money is gone", async () => {
  const { till } = open({ ann: 5 });
  await till.pay("ann", 4);
  assert.deepEqual(await till.pay("ann", 4), { paid: false, balance: 1 });
});

test("two payments at the same moment can't spend the same money", async () => {
  const { cards, till } = open({ ann: 5 });
  const results = await Promise.all([till.pay("ann", 4), till.pay("ann", 4)]);
  assert.deepEqual(results.map(({ paid }) => paid), [true, false]);
  assert.equal(await cards.read("ann"), 1);
});

test("many small payments at once all count", async () => {
  const { cards, till } = open({ ann: 10 });
  await Promise.all(Array.from({ length: 10 }, () => till.pay("ann", 1)));
  assert.equal(await cards.read("ann"), 0);
});

test("cards don't wait for each other", async () => {
  const { till } = open({ ann: 5, bob: 5 });
  const results = await Promise.all([till.pay("ann", 4), till.pay("bob", 4)]);
  assert.ok(results.every(({ paid }) => paid));
});

test("a failed payment gives the lock back", async () => {
  const { till } = open({ ann: 5 });
  await assert.rejects(till.pay("nobody", 1), /Unknown card/);
  await assert.rejects(till.pay("nobody", 1), /Unknown card/);
  assert.equal(openLocks(), 0);
});
