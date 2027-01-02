import assert from "node:assert/strict";
import test from "node:test";
import { createDownloads } from "../src/downloads.js";

const disk = new Map([
  ["/srv/files/menu.pdf", "the menu"],
  ["/srv/files/2026/price list.pdf", "the prices"],
  ["/srv/files-private/salaries.csv", "SECRET"],
  ["/srv/filesystem.log", "SECRET"],
  ["/etc/passwd", "SECRET"],
]);
const download = createDownloads("/srv/files", disk);

test("downloads a file", () => {
  assert.deepEqual(download("menu.pdf"), { status: 200, content: "the menu" });
  assert.deepEqual(download("/menu.pdf"), { status: 200, content: "the menu" });
});

test("downloads from a folder inside, with spaces in the name", () => {
  assert.equal(download("2026/price%20list.pdf").content, "the prices");
});

test("a path that goes up and comes back is fine", () => {
  assert.equal(download("2026/../menu.pdf").status, 200);
});

test("says when a file doesn't exist", () => {
  assert.equal(download("nope.pdf").status, 404);
});

test("refuses files further up", () => {
  assert.equal(download("../../etc/passwd").status, 403);
  assert.equal(download("..%2F..%2Fetc%2Fpasswd").status, 403);
});

test("refuses a folder with a similar name", () => {
  assert.equal(download("../files-private/salaries.csv").status, 403);
});

test("refuses a file with a similar name", () => {
  assert.equal(download("../filesystem.log").status, 403);
});
