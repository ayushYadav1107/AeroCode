import assert from "node:assert/strict";
import test from "node:test";
import { createSearchBox } from "../src/search-box.js";

// A server whose answers arrive when the test says so.
function createServer() {
  const waiting = new Map();
  return {
    find: (text) => new Promise((resolve) => waiting.set(text, resolve)),
    async answer(text, hotels) {
      waiting.get(text)(hotels);
      await new Promise((resolve) => setImmediate(resolve));
    },
  };
}

test("shows the hotels for what was typed", async () => {
  const server = createServer();
  const box = createSearchBox(server.find);
  void box.type("rome");
  assert.equal(box.state.status, "searching");
  await server.answer("rome", ["Hotel Roma"]);
  assert.deepEqual(box.state, { text: "rome", hotels: ["Hotel Roma"], status: "found" });
});

test("says when there is nothing", async () => {
  const server = createServer();
  const box = createSearchBox(server.find);
  void box.type("xyz");
  await server.answer("xyz", []);
  assert.equal(box.state.status, "nothing found");
});

test("answers in the right order show the last one", async () => {
  const server = createServer();
  const box = createSearchBox(server.find);
  void box.type("ber");
  void box.type("berlin");
  await server.answer("ber", ["Hotel Bern"]);
  await server.answer("berlin", ["Hotel Berlin"]);
  assert.deepEqual(box.state.hotels, ["Hotel Berlin"]);
});

test("a late answer doesn't replace a newer one", async () => {
  const server = createServer();
  const box = createSearchBox(server.find);
  void box.type("ber");
  void box.type("berlin");
  await server.answer("berlin", ["Hotel Berlin"]);
  await server.answer("ber", ["Hotel Bern"]);
  assert.deepEqual(box.state.hotels, ["Hotel Berlin"]);
  assert.equal(box.state.status, "found");
});

test("a late answer doesn't fill an empty box", async () => {
  const server = createServer();
  const box = createSearchBox(server.find);
  void box.type("rome");
  void box.type("");
  await server.answer("rome", ["Hotel Roma"]);
  assert.deepEqual(box.state, { text: "", hotels: [], status: "idle" });
});
