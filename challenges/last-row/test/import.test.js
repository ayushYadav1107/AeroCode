import assert from "node:assert/strict";
import test from "node:test";
import { importContacts } from "../src/import.js";

// Cuts a file into pieces, the way it arrives when someone uploads it.
async function* inPieces(text, size) {
  for (let i = 0; i < text.length; i += size) yield text.slice(i, i + size);
}

const FILE = "Name;Email\nAda;ada@example.com\nAlan;alan@example.com\nGrace;grace@example.com";
const names = async (text, size = 1_000) =>
  (await importContacts(inPieces(text, size))).contacts.map(({ name }) => name);

test("imports a file that ends with a line break", async () => {
  assert.deepEqual(await names(`${FILE}\n`), ["Ada", "Alan", "Grace"]);
});

test("imports a file that doesn't end with a line break", async () => {
  assert.deepEqual(await names(FILE), ["Ada", "Alan", "Grace"]);
});

test("gives the same result however the file is cut up", async () => {
  for (const size of [1, 7, 25]) {
    assert.deepEqual(await names(FILE, size), ["Ada", "Alan", "Grace"], `pieces of ${size}`);
  }
});

test("reports rows without an email address", async () => {
  const { contacts, skipped } = await importContacts(inPieces("Name;Email\nAda\nAlan;alan@example.com\n", 10));
  assert.deepEqual(contacts.map(({ name }) => name), ["Alan"]);
  assert.deepEqual(skipped, [2]);
});

test("ignores empty rows and empty files", async () => {
  assert.deepEqual(await names("Name;Email\n\nAda;ada@example.com\n\n"), ["Ada"]);
  assert.deepEqual(await names(""), []);
});
