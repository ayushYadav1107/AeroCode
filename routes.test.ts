// run: npm test
import assert from "node:assert/strict";
import test from "node:test";
import { HOME, safePath } from "./routes";

test("only returns people to pages on this site", () => {
  assert.equal(safePath("/challenges/stuck-uploads?beat=90"), "/challenges/stuck-uploads?beat=90");
  for (const path of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", undefined, ["/a"]]) {
    assert.equal(safePath(path), HOME);
  }
});
