import assert from "node:assert/strict";
import test from "node:test";
import { byline, displayName } from "../src/profile.js";

test("short names stay as they are", () => {
  assert.equal(displayName({ name: "  Zoë   Ng " }), "Zoë Ng");
  assert.equal(displayName({ name: "Twelve chars" }), "Twelve chars");
});

test("long names are cut", () => {
  assert.equal(displayName({ name: "Maximilian Mustermann" }), "Maximilian…");
  assert.equal(displayName({ name: "Bartholomew Simpson" }), "Bartholomew…");
});

test("people without a name are anonymous", () => {
  assert.equal(byline({ author: { name: "  " }, minutes: 4 }), "Anonymous, 4 min read");
});

test("never cuts an emoji in half", () => {
  const name = displayName({ name: "Team Rocket👋 Jessie" });
  assert.equal(name, "Team Rocket…");
  assert.ok(displayName({ name: "Team Rocke👋 Jessie" }).isWellFormed(), "ends in half an emoji");
});

test("counts an emoji as one character", () => {
  assert.equal(displayName({ name: "🎉🎉🎉🎉🎉🎉🎉🎉" }), "🎉🎉🎉🎉🎉🎉🎉🎉");
  assert.equal(displayName({ name: "Party🎉Planner Pro" }), "Party🎉Plann…");
});
