import assert from "node:assert/strict";
import test from "node:test";
import { deliver } from "../src/notifier.js";

const day = { quietHours: "09:00-17:00" };
const night = { quietHours: "22:00-07:00" };
const at = (settings, hour) => deliver({ text: "Hi" }, settings, hour);

test("buzzes when there are no quiet hours", () => {
  assert.equal(at({ quietHours: null }, 3), "buzz");
});

test("stays silent during the day shift's quiet hours", () => {
  assert.deepEqual([8, 9, 12, 16, 17].map((hour) => at(day, hour)), [
    "buzz",
    "silent",
    "silent",
    "silent",
    "buzz",
  ]);
});

test("stays silent before midnight", () => {
  assert.equal(at(night, 23), "silent");
});

test("stays silent after midnight", () => {
  assert.equal(at(night, 3), "silent");
});

test("starts and stops at the right hour", () => {
  assert.deepEqual([21, 22, 6, 7].map((hour) => at(night, hour)), ["buzz", "silent", "silent", "buzz"]);
});

test("urgent messages always buzz", () => {
  assert.equal(deliver({ text: "Flood!", urgent: true }, day, 12), "buzz");
});
