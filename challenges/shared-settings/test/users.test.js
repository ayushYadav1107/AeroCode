import assert from "node:assert/strict";
import test from "node:test";
import { createUsers } from "../src/users.js";

test("a setting can be changed", () => {
  const users = createUsers();
  users.signUp("ada");
  users.change("ada", "language", "de");
  assert.equal(users.settingsOf("ada").language, "de");
});

test("changing the language doesn't affect anyone else", () => {
  const users = createUsers();
  users.signUp("ada");
  users.signUp("bob");
  users.change("ada", "language", "fr");
  assert.equal(users.settingsOf("bob").language, "en");
});

test("changing the theme doesn't affect anyone else", () => {
  const users = createUsers();
  users.signUp("ada");
  users.signUp("bob");
  users.change("ada", "display.theme", "dark");
  assert.equal(users.settingsOf("ada").display.theme, "dark");
  assert.equal(users.settingsOf("bob").display.theme, "light");
});

test("new users always start with the defaults", () => {
  const users = createUsers();
  users.signUp("ada");
  users.change("ada", "notifications.email", false);
  assert.deepEqual(users.signUp("cleo").settings.notifications, { email: true, push: false });
});

test("settings a user doesn't touch stay the same", () => {
  const users = createUsers();
  users.signUp("ada");
  users.change("ada", "language", "de");
  assert.equal(users.settingsOf("ada").display.fontSize, 16);
});
