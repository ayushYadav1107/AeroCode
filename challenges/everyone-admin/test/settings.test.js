import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { openAdminPage } from "../src/pages.js";
import { defaultSettings, importSettings } from "../src/settings.js";

const newUser = (name) => ({ name, settings: defaultSettings() });

// Clears up after an attack that worked, so the other tests still mean something.
afterEach(() => {
  delete Object.prototype.isAdmin;
});

test("imports settings and keeps the rest", () => {
  const user = newUser("Ana");
  importSettings(user, '{ "theme": "dark", "editor": { "fontSize": 18 } }');
  assert.deepEqual(user.settings, { theme: "dark", editor: { fontSize: 18, tabs: false }, shortcuts: {} });
});

test("imports new shortcuts", () => {
  const user = newUser("Ana");
  importSettings(user, '{ "shortcuts": { "save": "Ctrl+S" } }');
  assert.deepEqual(user.settings.shortcuts, { save: "Ctrl+S" });
});

test("refuses files that aren't JSON", () => {
  assert.equal(importSettings(newUser("Ana"), "theme=dark").ok, false);
});

test("only admins can open the admin page", () => {
  assert.equal(openAdminPage({ name: "Root", isAdmin: true }).status, 200);
  assert.equal(openAdminPage(newUser("Ana")).status, 403);
});

test("an import can't make other people admins", () => {
  importSettings(newUser("Mallory"), '{ "__proto__": { "isAdmin": true } }');
  assert.equal(openAdminPage(newUser("Ana")).status, 403);
  assert.equal({}.isAdmin, undefined);
});

test("not through the constructor either", () => {
  importSettings(newUser("Mallory"), '{ "constructor": { "prototype": { "isAdmin": true } } }');
  importSettings(newUser("Mallory"), '{ "editor": { "__proto__": { "isAdmin": true } } }');
  assert.equal(openAdminPage(newUser("Ana")).status, 403);
});
