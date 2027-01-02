import assert from "node:assert/strict";
import test from "node:test";
import { changeText, openDocument } from "../src/documents.js";

const maya = { id: "maya", role: "editor", teams: ["legal"] };
const noor = { id: "noor", role: "editor", teams: ["legal"] };
const sam = { id: "sam", role: "viewer", teams: ["legal"] };
const contract = { ownerId: "maya", team: "legal", text: "Draft", locked: false, isPublic: false };

test("the owner can edit an open document", () => {
  const result = changeText(maya, contract, "Final");
  assert.equal(result.ok, true);
  assert.equal(result.document.text, "Final");
});

test("an editor on the same team can edit it too", () => {
  assert.equal(changeText(noor, contract, "Final").ok, true);
});

test("a viewer can read it but not edit it", () => {
  assert.equal(openDocument(sam, contract).ok, true);
  assert.deepEqual(changeText(sam, contract, "Final"), {
    ok: false,
    message: "You can't edit this document",
  });
});

test("an editor can't change a locked document", () => {
  const result = changeText(noor, { ...contract, locked: true }, "Changed");
  assert.deepEqual(result, { ok: false, message: "This document is locked" });
});

test("the owner can't change a locked document either", () => {
  const result = changeText(maya, { ...contract, locked: true }, "Changed");
  assert.deepEqual(result, { ok: false, message: "This document is locked" });
});
