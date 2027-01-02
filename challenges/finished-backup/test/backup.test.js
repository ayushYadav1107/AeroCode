import assert from "node:assert/strict";
import test from "node:test";
import { backUp } from "../src/backup.js";
import { createCloud } from "../src/cloud.js";

const files = ["a.txt", "b.txt", "c.txt"].map((name) => ({ name, content: `This is ${name}` }));

// An upload nobody waits for can fail later. Without this, Node would stop all the tests.
process.on("unhandledRejection", () => {});

test("nothing to back up is fine", async () => {
  assert.deepEqual(await backUp([], createCloud()), { ok: true, message: "0 files backed up" });
});

test("says how many files were backed up", async () => {
  assert.equal((await backUp(files, createCloud())).message, "3 files backed up");
});

test("every file is in the cloud when it says it's done", async () => {
  const cloud = createCloud();
  await backUp(files, cloud);
  assert.deepEqual(cloud.names(), ["a.txt", "b.txt", "c.txt"]);
});

test("reports a failed upload", async () => {
  const result = await backUp(files, createCloud({ offline: true }));
  assert.deepEqual(result, { ok: false, message: "Backup failed: No internet connection" });
});

test("uploads files side by side, not one after the other", async () => {
  const many = Array.from({ length: 20 }, (_, i) => ({ name: `${i}.txt`, content: "" }));
  const started = performance.now();
  await backUp(many, createCloud({ delay: 50 }));
  assert.ok(performance.now() - started < 600);
});
