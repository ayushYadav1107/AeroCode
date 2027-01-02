import assert from "node:assert/strict";
import test from "node:test";
import { shorten, table, wrap } from "../src/text.js";

test("keeps short text on one line", () => {
  assert.deepEqual(wrap("hello world", 20), ["hello world"]);
});

test("breaks between words", () => {
  assert.deepEqual(wrap("the quick brown fox", 10), ["the quick", "brown fox"]);
});

test("uses the full width", () => {
  assert.deepEqual(wrap("ab cd ef", 5), ["ab cd", "ef"]);
});

test("cuts words that don't fit on any line", () => {
  assert.deepEqual(wrap("go abcdefgh now", 3), ["go", "abc", "def", "gh", "now"]);
  assert.deepEqual(wrap("abcd", 4), ["abcd"]);
});

test("ignores extra spaces", () => {
  assert.deepEqual(wrap("  a   b  ", 10), ["a b"]);
  assert.deepEqual(wrap("", 10), []);
});

test("shortens only when needed", () => {
  assert.equal(shorten("Exactly ten", 11), "Exactly ten");
  assert.equal(shorten("A very long title", 10), "A very...");
  assert.equal(shorten("abcdefghijk", 10), "abcdefg...");
});

test("lines up columns", () => {
  const rows = [["Item", "Qty"], ["Tea", 2], ["Coffee", 10]];
  assert.equal(table(rows), "Item    Qty\nTea       2\nCoffee   10");
});
