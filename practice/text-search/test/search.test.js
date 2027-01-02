import assert from "node:assert/strict";
import test from "node:test";
import { buildIndex, highlight, search } from "../src/search.js";

const index = buildIndex([
  { title: "Brewing tea", body: "Water, leaves and time." },
  { title: "Coffee at home", body: "Grind, pour, wait. Better than tea? Tea fans say no." },
  { title: "Iced drinks", body: "Cold tea is easy. Cold coffee is easier." },
  { title: "Crème brûlée", body: "Burn the sugar." },
]);
const titles = (query, options) => search(index, query, options).results.map(({ title }) => title);

test("finds words in any case", () => {
  assert.deepEqual(titles("SUGAR"), ["Crème brûlée"]);
});

test("understands accents", () => {
  assert.deepEqual(titles("crème"), ["Crème brûlée"]);
});

test("needs every word to match", () => {
  assert.deepEqual(titles("tea water"), ["Brewing tea"]);
  assert.deepEqual(titles("tea unicorn"), []);
});

test("puts title matches first, then the most mentions", () => {
  assert.deepEqual(titles("tea"), ["Brewing tea", "Coffee at home", "Iced drinks"]);
  assert.deepEqual(titles("coffee"), ["Coffee at home", "Iced drinks"]);
});

test("an empty search finds nothing", () => {
  assert.deepEqual(search(index, "  ?! "), { total: 0, pages: 0, results: [] });
});

test("splits results into pages", () => {
  const first = search(index, "tea", { perPage: 2 });
  assert.equal(first.total, 3);
  assert.equal(first.pages, 2);
  assert.equal(first.results.length, 2);
  assert.deepEqual(titles("tea", { perPage: 2, page: 2 }), ["Iced drinks"]);
});

test("marks whole words only", () => {
  assert.equal(highlight("Tea and steam, TEA", "tea"), "[Tea] and steam, [TEA]");
  assert.equal(highlight("nothing here", ""), "nothing here");
});
