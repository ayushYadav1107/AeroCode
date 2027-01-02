import assert from "node:assert/strict";
import test from "node:test";
import { can, removeFrom, roleOf, shareWith } from "../src/sharing.js";

const ann = { id: "ann", teams: [] };
const bob = { id: "bob", teams: ["design"] };
const eve = { id: "eve", teams: [] };
const doc = { ownerId: "ann", linkRole: "none", shares: [] };
const withShares = (...shares) => ({ ...doc, shares });

test("the owner can do everything", () => {
  assert.equal(roleOf(doc, ann), "owner");
  assert.equal(can(doc, ann, "edit"), true);
});

test("strangers can't even look", () => {
  assert.equal(roleOf(doc, eve), "none");
  assert.equal(can(doc, eve, "view"), false);
});

test("a share with someone's team counts for them", () => {
  const shared = withShares({ teamId: "design", role: "comment" });
  assert.equal(roleOf(shared, bob), "comment");
  assert.equal(roleOf(shared, eve), "none");
});

test("the strongest of several roles wins", () => {
  const shared = withShares({ userId: "bob", role: "edit" }, { teamId: "design", role: "view" });
  assert.equal(roleOf(shared, bob), "edit");
  assert.equal(roleOf({ ...shared, linkRole: "view" }, bob), "edit");
});

test("visitors who aren't signed in get what the link allows", () => {
  const shared = { ...withShares({ userId: "bob", role: "edit" }), linkRole: "view" };
  assert.equal(roleOf(shared, null), "view");
  assert.equal(can(shared, null, "view"), true);
  assert.equal(can(shared, null, "comment"), false);
});

test("a share stops working the moment it ends", () => {
  const shared = withShares({ userId: "bob", role: "view", until: 1000 });
  assert.equal(roleOf(shared, bob, 999), "view");
  assert.equal(roleOf(shared, bob, 1000), "none");
});

test("sharing again replaces the old role", () => {
  const first = shareWith(doc, ann, { userId: "bob", role: "edit" });
  const second = shareWith(first, ann, { userId: "bob", role: "view" });
  assert.equal(second.shares.length, 1);
  assert.equal(roleOf(second, bob), "view");
});

test("people who can only comment can't share", () => {
  const shared = withShares({ userId: "bob", role: "comment" });
  assert.throws(() => shareWith(shared, bob, { userId: "eve", role: "view" }), /can't share/);
  assert.equal(shareWith(withShares({ userId: "bob", role: "edit" }), bob, { userId: "eve", role: "view" }).shares.length, 2);
});

test("nobody can be made a second owner", () => {
  assert.throws(() => shareWith(doc, ann, { userId: "eve", role: "owner" }), /only one owner/);
});

test("only the owner can remove someone else", () => {
  const shared = withShares({ userId: "bob", role: "edit" }, { userId: "eve", role: "view" });
  assert.throws(() => removeFrom(shared, bob, "eve"), /Only the owner/);
  assert.equal(roleOf(removeFrom(shared, ann, "eve"), eve), "none");
  assert.equal(roleOf(removeFrom(shared, eve, "eve"), bob), "edit");
});
