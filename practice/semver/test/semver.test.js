import assert from "node:assert/strict";
import test from "node:test";
import { compare, newest, parse, satisfies } from "../src/semver.js";

test("reads each part as a number", () => {
  assert.deepEqual(parse(" v1.20.3 "), { major: 1, minor: 20, patch: 3, tag: undefined });
  assert.equal(parse("1.0.0-beta").tag, "beta");
  assert.throws(() => parse("1.2"), TypeError);
});

test("compares numbers, not text", () => {
  assert.ok(compare("1.10.0", "1.9.0") > 0);
  assert.ok(compare("1.2.3", "2.0.0") < 0);
  assert.equal(compare("1.2.3", "1.2.3"), 0);
});

test("a tagged version comes before the real one", () => {
  assert.ok(compare("1.0.0-beta", "1.0.0") < 0);
  assert.ok(compare("1.0.0", "1.0.0-beta") > 0);
  assert.ok(compare("1.0.0-alpha", "1.0.0-beta") < 0);
});

test("finds the newest version and leaves the list alone", () => {
  const versions = ["1.2.0", "1.10.0", "1.9.9"];
  assert.equal(newest(versions), "1.10.0");
  assert.deepEqual(versions, ["1.2.0", "1.10.0", "1.9.9"]);
});

test("an exact range only allows that version", () => {
  assert.equal(satisfies("1.2.3", "1.2.3"), true);
  assert.equal(satisfies("1.2.4", "1.2.3"), false);
});

test("^ allows new features but not breaking changes", () => {
  assert.equal(satisfies("1.2.0", "^1.2.0"), true);
  assert.equal(satisfies("1.9.0", "^1.2.0"), true);
  assert.equal(satisfies("2.0.0", "^1.2.0"), false);
  assert.equal(satisfies("1.1.9", "^1.2.0"), false);
});

test("^ is stricter before 1.0.0", () => {
  assert.equal(satisfies("0.2.5", "^0.2.0"), true);
  assert.equal(satisfies("0.3.0", "^0.2.0"), false);
  assert.equal(satisfies("1.2.0", "^0.2.0"), false);
});

test("~ only allows fixes", () => {
  assert.equal(satisfies("1.2.9", "~1.2.3"), true);
  assert.equal(satisfies("1.3.0", "~1.2.3"), false);
  assert.equal(satisfies("2.2.3", "~1.2.3"), false);
});

test("ranges skip tagged versions", () => {
  assert.equal(satisfies("1.5.0-beta", "^1.2.0"), false);
});
