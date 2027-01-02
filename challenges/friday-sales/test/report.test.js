import assert from "node:assert/strict";
import test from "node:test";
import { receipt } from "../src/receipt.js";
import { salesPerDay, title } from "../src/report.js";

const newYork = { name: "New York", timeZone: "America/New_York" };
const london = { name: "London", timeZone: "Europe/London" };
const tokyo = { name: "Tokyo", timeZone: "Asia/Tokyo" };

test("receipts show the shop's own date", () => {
  const sale = { time: "2026-01-10T02:00:00Z", amount: 12.5 };
  assert.equal(receipt(newYork, sale), "New York, 2026-01-09: $12.50");
});

test("adds up sales from the same day", () => {
  const sales = [
    { time: "2026-01-09T12:00:00Z", amount: 10 },
    { time: "2026-01-09T18:30:00Z", amount: 5 },
    { time: "2026-01-08T12:00:00Z", amount: 7 },
  ];
  assert.deepEqual(salesPerDay(london, sales), [["2026-01-08", 7], ["2026-01-09", 15]]);
});

test("Friday night in New York is still Friday", () => {
  const sales = [
    { time: "2026-01-09T17:00:00Z", amount: 20 }, // noon
    { time: "2026-01-10T02:00:00Z", amount: 30 }, // 9 pm
  ];
  assert.deepEqual(salesPerDay(newYork, sales), [["2026-01-09", 50]]);
});

test("Saturday morning in Tokyo is already Saturday", () => {
  const sales = [{ time: "2026-01-09T23:30:00Z", amount: 8 }]; // 8:30 am on Saturday
  assert.deepEqual(salesPerDay(tokyo, sales), [["2026-01-10", 8]]);
});

test("the title uses the same days", () => {
  assert.equal(
    title(tokyo, "2026-01-08T15:00:00Z", "2026-01-09T14:59:59Z"),
    "Tokyo: 2026-01-09 to 2026-01-09",
  );
});
