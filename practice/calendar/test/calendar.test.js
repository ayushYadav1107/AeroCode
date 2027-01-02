import assert from "node:assert/strict";
import test from "node:test";
import { clock, freeSlots, joinMeetings } from "../src/calendar.js";

const day = { start: 540, end: 1020 };

test("joins meetings that overlap", () => {
  const meetings = [{ start: 600, end: 660 }, { start: 630, end: 700 }];
  assert.deepEqual(joinMeetings(meetings), [{ start: 600, end: 700 }]);
});

test("joins meetings that touch", () => {
  const meetings = [{ start: 600, end: 660 }, { start: 660, end: 700 }];
  assert.deepEqual(joinMeetings(meetings), [{ start: 600, end: 700 }]);
});

test("a short meeting inside a long one changes nothing", () => {
  const meetings = [{ start: 600, end: 800 }, { start: 620, end: 640 }];
  assert.deepEqual(joinMeetings(meetings), [{ start: 600, end: 800 }]);
});

test("sorts first and leaves the original meetings alone", () => {
  const meetings = [{ start: 700, end: 760 }, { start: 600, end: 720 }];
  assert.deepEqual(joinMeetings(meetings), [{ start: 600, end: 760 }]);
  assert.deepEqual(meetings, [{ start: 700, end: 760 }, { start: 600, end: 720 }]);
});

test("an empty day is one long slot", () => {
  assert.deepEqual(freeSlots([], day, 30), [day]);
});

test("finds the gaps between meetings", () => {
  const meetings = [{ start: 600, end: 660 }, { start: 900, end: 1020 }];
  assert.deepEqual(freeSlots(meetings, day, 30), [
    { start: 540, end: 600 },
    { start: 660, end: 900 },
  ]);
});

test("a gap of exactly the right length counts", () => {
  const meetings = [{ start: 570, end: 990 }];
  assert.deepEqual(freeSlots(meetings, day, 30), [
    { start: 540, end: 570 },
    { start: 990, end: 1020 },
  ]);
  assert.deepEqual(freeSlots(meetings, day, 31), []);
});

test("ignores meetings outside the day", () => {
  const meetings = [{ start: 400, end: 500 }, { start: 1100, end: 1160 }];
  assert.deepEqual(freeSlots(meetings, day, 30), [day]);
});

test("writes times the usual way", () => {
  assert.equal(clock(545), "09:05");
  assert.equal(clock(600), "10:00");
  assert.equal(clock(659), "10:59");
});
