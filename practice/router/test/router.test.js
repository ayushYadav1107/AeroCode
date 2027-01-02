import assert from "node:assert/strict";
import test from "node:test";
import { createRouter, match } from "../src/router.js";

test("matches a fixed path", () => {
  assert.deepEqual(match("/about", "/about"), {});
  assert.equal(match("/about", "/contact"), null);
});

test("ignores a trailing slash", () => {
  assert.deepEqual(match("/about", "/about/"), {});
});

test("reads named parts and decodes them", () => {
  assert.deepEqual(match("/users/:id/posts/:slug", "/users/7/posts/caf%C3%A9"), {
    id: "7",
    slug: "café",
  });
});

test("rejects paths that are too short or too long", () => {
  assert.equal(match("/users/:id", "/users"), null);
  assert.equal(match("/users/:id", "/users/7/edit"), null);
});

test("a star takes the rest of the path, even if it is empty", () => {
  assert.deepEqual(match("/files/*", "/files/a/b.txt"), { rest: "a/b.txt" });
  assert.deepEqual(match("/files/*", "/files"), { rest: "" });
});

test("the first route that fits wins", () => {
  const router = createRouter().add("GET", "/users/me", "me").add("GET", "/users/:id", "user");
  assert.equal(router.find("GET", "/users/me").handler, "me");
  const found = router.find("GET", "/users/7?tab=posts");
  assert.equal(found.handler, "user");
  assert.deepEqual(found.params, { id: "7" });
});

test("tells a wrong method apart from a missing page", () => {
  const router = createRouter().add("GET", "/users", "list").add("POST", "/users", "create");
  assert.equal(router.find("POST", "/users").handler, "create");
  assert.equal(router.find("DELETE", "/users").status, 405);
  assert.equal(router.find("GET", "/nope").status, 404);
});
