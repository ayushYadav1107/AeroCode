import assert from "node:assert/strict";
import test from "node:test";
import { newestOnly, runAll, shareRunning, withTimeout } from "../src/async-helpers.js";

/** A promise that is settled from the outside. */
function later() {
  let resolve, reject;
  const promise = new Promise((yes, no) => ([resolve, reject] = [yes, no]));
  return { promise, resolve, reject };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

test("results come back in the order of the jobs", async () => {
  const slow = later();
  const all = runAll([() => slow.promise, async () => "b", async () => "c"]);
  await settle();
  slow.resolve("a");
  assert.deepEqual(await all, ["a", "b", "c"]);
});

test("never runs more jobs at once than allowed", async () => {
  const jobs = Array.from({ length: 5 }, later);
  let running = 0;
  let most = 0;
  const all = runAll(
    jobs.map(({ promise }) => async () => {
      most = Math.max(most, ++running);
      await promise;
      running -= 1;
    }),
  );
  for (const { resolve } of jobs) {
    resolve();
    await settle();
  }
  await all;
  assert.equal(most, 2);
});

test("reports progress after each job", async () => {
  const seen = [];
  await runAll([async () => {}, async () => {}, async () => {}], 1, (done) => seen.push(done));
  assert.deepEqual(seen, [1, 2, 3]);
});

test("nothing to do is fine", async () => {
  assert.deepEqual(await runAll([]), []);
});

test("one failing job fails the whole run", async () => {
  await assert.rejects(runAll([async () => { throw new Error("no space"); }, async () => "b"]), /no space/);
});

test("an old answer that comes back late is ignored", async () => {
  const answers = { a: later(), ab: later() };
  const search = newestOnly((query) => answers[query].promise);
  const first = search("a");
  const second = search("ab");
  answers.ab.resolve("results for ab");
  answers.a.resolve("results for a");
  assert.equal(await second, "results for ab");
  assert.equal(await first, undefined);
});

test("two calls at once share one answer, and the next one asks again", async () => {
  let calls = 0;
  const load = shareRunning(async () => ++calls);
  assert.deepEqual(await Promise.all([load(), load()]), [1, 1]);
  assert.equal(await load(), 2);
});

test("a failed call doesn't block the next one", async () => {
  let fails = true;
  const load = shareRunning(async () => {
    if (fails) throw new Error("offline");
    return "ok";
  });
  await assert.rejects(load(), /offline/);
  fails = false;
  assert.equal(await load(), "ok");
});

test("gives up when the answer takes too long", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const waiting = withTimeout(later().promise, 500);
  t.mock.timers.tick(500);
  await assert.rejects(waiting, /No answer after 500 ms/);
});

test("an answer in time leaves no timer behind", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cleared = 0;
  t.mock.method(globalThis, "clearTimeout", () => (cleared += 1));
  assert.equal(await withTimeout(Promise.resolve("fast"), 500), "fast");
  assert.equal(cleared, 1);
});
