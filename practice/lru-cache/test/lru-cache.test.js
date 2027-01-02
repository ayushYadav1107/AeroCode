import assert from "node:assert/strict";
import test from "node:test";
import { LruCache } from "../src/lru-cache.js";

test("returns what was stored", () => {
  const cache = new LruCache(2);
  cache.set("a", 1);
  assert.equal(cache.get("a"), 1);
  assert.equal(cache.get("b"), undefined);
});

test("keeps exactly as many entries as the limit", () => {
  const cache = new LruCache(2);
  cache.set("a", 1);
  cache.set("b", 2);
  assert.equal(cache.size, 2);
  cache.set("c", 3);
  assert.equal(cache.size, 2);
});

test("drops the entry that was used longest ago", () => {
  const cache = new LruCache(2);
  cache.set("a", 1);
  cache.set("b", 2);
  cache.get("a");
  cache.set("c", 3);
  assert.equal(cache.has("b"), false);
  assert.equal(cache.has("a"), true);
});

test("storing a key again makes it the newest", () => {
  const cache = new LruCache(3);
  cache.set("a", 1);
  cache.set("b", 2);
  cache.set("a", 3);
  assert.deepEqual(cache.keys(), ["b", "a"]);
  assert.equal(cache.get("a"), 3);
});

test("looking up a missing key doesn't add it", () => {
  const cache = new LruCache(2);
  cache.get("ghost");
  assert.equal(cache.size, 0);
});

test("reports what it drops", () => {
  const dropped = [];
  const cache = new LruCache(1, { onDrop: (key, value) => dropped.push([key, value]) });
  cache.set("a", 1);
  cache.set("b", 2);
  assert.deepEqual(dropped, [["a", 1]]);
});

test("accepts a limit of 1 but not 0", () => {
  assert.equal(new LruCache(1).size, 0);
  assert.throws(() => new LruCache(0), RangeError);
});
