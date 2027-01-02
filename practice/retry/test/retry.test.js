import assert from "node:assert/strict";
import test from "node:test";
import { delayFor, GaveUp, retry } from "../src/retry.js";

function failing(times) {
  const calls = [];
  const task = async (attempt) => {
    calls.push(attempt);
    if (calls.length <= times) throw new Error(`failure ${calls.length}`);
    return "done";
  };
  return { calls, task };
}

function recorder() {
  const waits = [];
  return { waits, wait: async (ms) => void waits.push(ms) };
}

test("returns the first success without waiting", async () => {
  const { calls, task } = failing(0);
  const { waits, wait } = recorder();
  assert.equal(await retry(task, { wait }), "done");
  assert.deepEqual(calls, [1]);
  assert.deepEqual(waits, []);
});

test("tries again after a failure", async () => {
  const { calls, task } = failing(2);
  const { waits, wait } = recorder();
  assert.equal(await retry(task, { wait }), "done");
  assert.deepEqual(calls, [1, 2, 3]);
  assert.deepEqual(waits, [100, 200]);
});

test("gives up after the last attempt, without one more wait", async () => {
  const { calls, task } = failing(9);
  const { waits, wait } = recorder();
  await assert.rejects(retry(task, { wait }), (error) => {
    assert.ok(error instanceof GaveUp);
    assert.equal(error.attempts, 3);
    assert.equal(error.cause.message, "failure 3");
    return true;
  });
  assert.equal(calls.length, 3);
  assert.equal(waits.length, 2);
});

test("stops at once when the error isn't worth retrying", async () => {
  const { calls, task } = failing(9);
  const { wait } = recorder();
  await assert.rejects(retry(task, { wait, shouldRetry: () => false }), /^Error: failure 1$/);
  assert.equal(calls.length, 1);
});

test("finishes waiting before the next attempt", async () => {
  const events = [];
  let tries = 0;
  const task = async () => {
    events.push("try");
    tries += 1;
    if (tries === 1) throw new Error("no");
  };
  const wait = () =>
    new Promise((resolve) =>
      setImmediate(() => {
        events.push("waited");
        resolve();
      }),
    );
  await retry(task, { wait });
  assert.deepEqual(events, ["try", "waited", "try"]);
});

test("doubles the delay up to the longest allowed", () => {
  assert.deepEqual([1, 2, 3, 4].map((n) => delayFor(n)), [100, 200, 400, 800]);
  assert.equal(delayFor(5, { first: 50, longest: 500 }), 500);
});
