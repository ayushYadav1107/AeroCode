import assert from "node:assert/strict";
import test from "node:test";
import { PriorityQueue } from "../src/priority-queue.js";

const drain = (queue) => {
  const values = [];
  for (let left = queue.size; left > 0; left -= 1) values.push(queue.pop());
  return values;
};

test("an empty queue has nothing to give", () => {
  const queue = new PriorityQueue();
  assert.equal(queue.size, 0);
  assert.equal(queue.peek(), undefined);
  assert.equal(queue.pop(), undefined);
  assert.equal(queue.size, 0);
});

test("gives back a single job", () => {
  const queue = new PriorityQueue();
  queue.push("only", 5);
  assert.equal(queue.peek(), "only");
  assert.equal(queue.pop(), "only");
  assert.equal(queue.size, 0);
});

test("the lowest number comes out first", () => {
  const queue = new PriorityQueue();
  queue.push("later", 3);
  queue.push("now", 1);
  queue.push("soon", 2);
  assert.equal(queue.peek(), "now");
  assert.deepEqual(drain(queue), ["now", "soon", "later"]);
});

test("sorts a longer list", () => {
  const queue = new PriorityQueue();
  const numbers = [9, 4, 7, 1, 8, 2, 6, 3, 5, 0, 12, 11, 10];
  for (const number of numbers) queue.push(number, number);
  assert.deepEqual(drain(queue), [...numbers].sort((a, b) => a - b));
});

test("equal jobs keep their order", () => {
  const queue = new PriorityQueue();
  for (const name of ["a", "b", "c", "d", "e", "f"]) queue.push(name, 1);
  assert.deepEqual(drain(queue), ["a", "b", "c", "d", "e", "f"]);
});

test("jobs can be added while others are taken out", () => {
  const queue = new PriorityQueue();
  queue.push("b", 2);
  queue.push("d", 4);
  assert.equal(queue.pop(), "b");
  queue.push("a", 1);
  queue.push("c", 3);
  assert.deepEqual(drain(queue), ["a", "c", "d"]);
});
