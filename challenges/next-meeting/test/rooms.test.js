import assert from "node:assert/strict";
import test from "node:test";
import { createRoom } from "../src/rooms.js";

function roomWith(...bookings) {
  const room = createRoom("Big room");
  for (const [who, from, to] of bookings) room.book(who, from, to);
  return room;
}

test("books an empty room", () => {
  assert.deepEqual(createRoom("Big room").book("Ana", "10:00", "11:00"), { ok: true });
});

test("refuses a meeting that starts during another one", () => {
  const room = roomWith(["Ana", "10:00", "11:00"]);
  assert.deepEqual(room.book("Ben", "10:30", "11:30"), { ok: false, reason: "already taken by Ana" });
});

test("refuses a meeting that covers another one completely", () => {
  assert.equal(roomWith(["Ana", "10:00", "11:00"]).book("Ben", "09:00", "12:00").ok, false);
});

test("allows a meeting right after another one", () => {
  assert.deepEqual(roomWith(["Ana", "10:00", "11:00"]).book("Ben", "11:00", "12:00"), { ok: true });
});

test("allows a meeting that exactly fills the gap", () => {
  const room = roomWith(["Ana", "09:00", "10:00"], ["Ben", "11:00", "12:00"]);
  assert.deepEqual(room.book("Cy", "10:00", "11:00"), { ok: true });
  assert.equal(room.count(), 3);
});

test("refuses a meeting that ends before it starts", () => {
  assert.equal(createRoom("Big room").book("Ana", "11:00", "10:00").ok, false);
});
