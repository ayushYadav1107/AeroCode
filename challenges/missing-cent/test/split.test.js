import assert from "node:assert/strict";
import test from "node:test";
import { billFor } from "../src/bill.js";
import { split } from "../src/split.js";

const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);

test("splits evenly when it can", () => {
  assert.deepEqual(split(1_000, 4), [250, 250, 250, 250]);
});

test("one person pays everything", () => {
  assert.deepEqual(split(999, 1), [999]);
});

test("somebody has to pay", () => {
  assert.throws(() => split(1_000, 0), RangeError);
});

test("the shares always add up to the bill", () => {
  for (const [cents, people] of [[1_000, 3], [10_000, 7], [1, 2], [99_999, 13]]) {
    assert.equal(sum(split(cents, people)), cents, `${cents} cents for ${people} people`);
  }
});

test("nobody pays more than a cent extra", () => {
  const shares = split(10_000, 7);
  assert.ok(Math.max(...shares) - Math.min(...shares) <= 1);
});

test("writes the bill", () => {
  assert.deepEqual(billFor(["Ana", "Ben", "Cy"], 1_000), [
    "Ana pays $3.34",
    "Ben pays $3.33",
    "Cy pays $3.33",
  ]);
});
