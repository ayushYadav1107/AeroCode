import assert from "node:assert/strict";
import test from "node:test";
import { createLimiter } from "../src/rate-limiter.js";

function setup(options = {}) {
  let time = 0;
  const limiter = createLimiter({ capacity: 3, perSecond: 0.5, now: () => time, ...options });
  return { limiter, pass: (ms) => void (time += ms) };
}

const count = (limiter, visitor, tries) =>
  Array.from({ length: tries }, () => limiter.allow(visitor)).filter(Boolean).length;

test("allows a burst up to the capacity", () => {
  const { limiter } = setup();
  assert.equal(count(limiter, "ann", 5), 3);
});

test("refills over time", () => {
  const { limiter, pass } = setup();
  count(limiter, "ann", 3);
  pass(1_000);
  assert.equal(limiter.allow("ann"), false);
  pass(1_000);
  assert.equal(limiter.allow("ann"), true);
  assert.equal(limiter.allow("ann"), false);
});

test("never saves up more than the capacity", () => {
  const { limiter, pass } = setup();
  limiter.allow("ann");
  pass(60_000);
  assert.equal(count(limiter, "ann", 9), 3);
});

test("visitors don't share a bucket", () => {
  const { limiter } = setup();
  count(limiter, "ann", 3);
  assert.equal(limiter.allow("bob"), true);
});

test("says how long to wait, rounded up", () => {
  const { limiter, pass } = setup();
  assert.equal(limiter.retryAfter("ann"), 0);
  count(limiter, "ann", 3);
  assert.equal(limiter.retryAfter("ann"), 2);
  pass(500);
  assert.equal(limiter.retryAfter("ann"), 2);
  pass(1_500);
  assert.equal(limiter.retryAfter("ann"), 0);
});

test("forgets visitors who have been away for a while", () => {
  const { limiter, pass } = setup();
  limiter.allow("ann");
  pass(1_000);
  limiter.allow("bob");
  assert.equal(limiter.cleanUp(), 2);
  pass(2_000);
  assert.equal(limiter.cleanUp(), 0);
});
