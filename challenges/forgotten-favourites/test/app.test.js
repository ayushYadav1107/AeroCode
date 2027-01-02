import assert from "node:assert/strict";
import test from "node:test";
import { openApp } from "../src/app.js";

// Works like localStorage, which only keeps text.
function createStorage() {
  const items = new Map();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, String(value)),
  };
}

test("starts with the defaults", () => {
  const app = openApp(createStorage());
  assert.equal(app.greeting(), "Hello");
  assert.equal(app.theme(), "light");
  assert.equal(app.isFavourite("Ramen"), false);
});

test("hearts turn on and off", () => {
  const app = openApp(createStorage());
  app.toggleFavourite("Ramen");
  assert.equal(app.isFavourite("Ramen"), true);
  app.toggleFavourite("Ramen");
  assert.equal(app.isFavourite("Ramen"), false);
});

test("remembers the name and theme", () => {
  const storage = createStorage();
  const app = openApp(storage);
  app.setName("Ines");
  app.setTheme("dark");
  assert.equal(openApp(storage).greeting(), "Hello, Ines");
  assert.equal(openApp(storage).theme(), "dark");
});

test("remembers favourites", () => {
  const storage = createStorage();
  const app = openApp(storage);
  app.toggleFavourite("Ramen");
  app.toggleFavourite("Pho");
  assert.equal(openApp(storage).isFavourite("Ramen"), true);
  assert.equal(openApp(storage).isFavourite("Pho"), true);
});

test("remembers that a favourite was removed", () => {
  const storage = createStorage();
  openApp(storage).toggleFavourite("Ramen");
  openApp(storage).toggleFavourite("Ramen");
  assert.equal(openApp(storage).isFavourite("Ramen"), false);
});
