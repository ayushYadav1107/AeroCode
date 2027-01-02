import assert from "node:assert/strict";
import test from "node:test";
import { createBus } from "../src/event-bus.js";

test("passes the data and the event name", () => {
  const bus = createBus();
  const seen = [];
  bus.on("saved", (data, event) => seen.push([data, event]));
  assert.equal(bus.emit("saved", 42), 1);
  assert.deepEqual(seen, [[42, "saved"]]);
});

test("only calls listeners for that event", () => {
  const bus = createBus();
  let calls = 0;
  bus.on("saved", () => (calls += 1));
  assert.equal(bus.emit("deleted"), 0);
  assert.equal(calls, 0);
});

test("a star hears everything", () => {
  const bus = createBus();
  const seen = [];
  bus.on("*", (_, event) => seen.push(event));
  bus.emit("saved");
  bus.emit("order.paid");
  assert.deepEqual(seen, ["saved", "order.paid"]);
});

test("a group hears its own events only", () => {
  const bus = createBus();
  const seen = [];
  bus.on("order.*", (_, event) => seen.push(event));
  for (const event of ["order.paid", "orders", "order", "user.paid"]) bus.emit(event);
  assert.deepEqual(seen, ["order.paid"]);
});

test("once listeners hear one matching event", () => {
  const bus = createBus();
  let calls = 0;
  bus.once("saved", () => (calls += 1));
  bus.emit("other");
  bus.emit("saved");
  bus.emit("saved");
  assert.equal(calls, 1);
  assert.equal(bus.count(), 0);
});

test("unsubscribing removes only that listener", () => {
  const bus = createBus();
  const seen = [];
  const stop = bus.on("saved", () => seen.push("a"));
  bus.on("saved", () => seen.push("b"));
  stop();
  bus.emit("saved");
  assert.deepEqual(seen, ["b"]);
});

test("a broken listener doesn't stop the rest", () => {
  const errors = [];
  const bus = createBus({ onError: (error, event) => errors.push([error.message, event]) });
  let reached = false;
  bus.on("saved", () => {
    throw new Error("oops");
  });
  bus.on("saved", () => (reached = true));
  bus.emit("saved");
  assert.equal(reached, true);
  assert.deepEqual(errors, [["oops", "saved"]]);
});
