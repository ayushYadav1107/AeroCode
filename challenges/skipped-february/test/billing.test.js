import assert from "node:assert/strict";
import test from "node:test";
import { chargesInMonth, renewalDays } from "../src/billing.js";

test("renews on the same day each month", () => {
  assert.deepEqual(renewalDays("2026-01-15", 3), ["2026-02-15", "2026-03-15", "2026-04-15"]);
});

test("carries on into the next year", () => {
  assert.deepEqual(renewalDays("2026-11-05", 3), ["2026-12-05", "2027-01-05", "2027-02-05"]);
});

test("uses the last day of the month when the month is too short", () => {
  assert.deepEqual(renewalDays("2026-01-31", 4), [
    "2026-02-28",
    "2026-03-31",
    "2026-04-30",
    "2026-05-31",
  ]);
});

test("uses February 29 in a leap year", () => {
  assert.deepEqual(renewalDays("2028-01-31", 1), ["2028-02-29"]);
});

test("charges a January 31 subscriber once in February and once in March", () => {
  assert.equal(chargesInMonth("2026-01-31", "2026-02"), 1);
  assert.equal(chargesInMonth("2026-01-31", "2026-03"), 1);
});
