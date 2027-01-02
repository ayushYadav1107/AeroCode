import assert from "node:assert/strict";
import test from "node:test";
import { createCache } from "../src/async-cache.js";

function setup(load = async (key, call) => `${key}${call}`) {
  let time = 0;
  const calls = [];
  const cache = createCache(
    async (key) => {
      calls.push(key);
      const call = calls.length;
      await new Promise((resolve) => setImmediate(resolve));
      return load(key, call);
    },
    { keepFor: 100, now: () => time },
  );
  return { cache, calls, pass: (ms) => void (time += ms) };
}

test("loads a value once and remembers it", async () => {
  const { cache, calls } = setup();
  assert.equal(await cache.get("a"), "a1");
  assert.equal(await cache.get("a"), "a1");
  assert.deepEqual(calls, ["a"]);
});

test("keeps keys apart", async () => {
  const { cache } = setup();
  assert.equal(await cache.get("a"), "a1");
  assert.equal(await cache.get("b"), "b2");
});

test("loads again exactly when the time is up", async () => {
  const { cache, pass } = setup();
  await cache.get("a");
  pass(99);
  assert.equal(await cache.get("a"), "a1");
  pass(1);
  assert.equal(await cache.get("a"), "a2");
});

test("people asking at the same time share one request", async () => {
  const { cache, calls } = setup();
  assert.deepEqual(await Promise.all([cache.get("a"), cache.get("a")]), ["a1", "a1"]);
  assert.equal(calls.length, 1);
});

test("a failure isn't remembered", async () => {
  const { cache } = setup(async (key, call) => {
    if (call === 1) throw new Error("offline");
    return `${key}${call}`;
  });
  await assert.rejects(cache.get("a"), /offline/);
  assert.equal(await cache.get("a"), "a2");
});

test("forget makes the next call load again", async () => {
  const { cache } = setup();
  await cache.get("a");
  cache.forget("a");
  assert.equal(await cache.get("a"), "a2");
});

test("removes only what has expired", async () => {
  const { cache, pass } = setup();
  await cache.get("a");
  pass(50);
  await cache.get("b");
  assert.equal(cache.removeExpired(), 0);
  pass(50);
  assert.equal(cache.removeExpired(), 1);
  assert.equal(await cache.get("b"), "b2");
});
