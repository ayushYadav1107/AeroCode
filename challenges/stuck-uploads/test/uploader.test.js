import assert from "node:assert/strict";
import test from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { uploadAll } from "../src/uploader.js";

const files = (count) => Array.from({ length: count }, (_, index) => `photo-${index + 1}.jpg`);

// Fails the test instead of letting it hang.
function finishes(upload) {
  const giveUp = sleep(500).then(() => {
    throw new Error("Some files were still waiting after half a second");
  });
  return Promise.race([upload, giveUp]);
}

test("uploads every file on a good connection", async () => {
  const result = await finishes(uploadAll(files(8), async () => {}));
  assert.equal(result.uploaded.length, 8);
  assert.deepEqual(result.failed, []);
});

test("never sends more than three files at once", async () => {
  let sending = 0;
  let most = 0;

  await finishes(
    uploadAll(files(8), async () => {
      sending += 1;
      most = Math.max(most, sending);
      await sleep(5);
      sending -= 1;
    }),
  );

  assert.equal(most, 3);
});

test("retries a file once before giving up on it", async () => {
  const attempts = {};
  const send = async (file) => {
    attempts[file] = (attempts[file] ?? 0) + 1;
    if (file === "photo-2.jpg") throw new Error("Connection lost");
  };

  const result = await finishes(uploadAll(files(3), send));
  assert.deepEqual(result.failed, ["photo-2.jpg"]);
  assert.deepEqual(attempts, { "photo-1.jpg": 1, "photo-2.jpg": 2, "photo-3.jpg": 1 });
});

test("uploads the rest after several files fail", async () => {
  const bad = files(3);
  const send = async (file) => {
    if (bad.includes(file)) throw new Error("Connection lost");
  };

  const result = await finishes(uploadAll(files(8), send));
  assert.deepEqual(result.failed, bad);
  assert.equal(result.uploaded.length, 5);
});

test("still finishes when every file fails", async () => {
  const send = async () => {
    throw new Error("Connection lost");
  };

  const result = await finishes(uploadAll(files(6), send));
  assert.equal(result.failed.length, 6);
});
