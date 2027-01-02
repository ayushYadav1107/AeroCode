// run: npm test
import assert from "node:assert/strict";
import test from "node:test";
import { changedLines, diffLines, originalLine } from "./diff-lines";
import { PRACTICE } from "./load";
import { dailySlug, pickBug, practiceBugs } from "./practice";
import { levelFor, nextReview, pointsFor, summarize, weakestSkill, weekNumber, type Solved } from "./stats";

const now = new Date("2027-01-10T12:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);
const solved = (change: Partial<Solved> = {}): Solved => ({
  slug: "x",
  title: "X",
  skill: "logic",
  difficulty: "Easy",
  solvedAt: now,
  seconds: 60,
  hints: 0,
  pins: null,
  ...change,
});

test("points reward difficulty and a right first guess, and hints cost a fifth each", () => {
  assert.equal(pointsFor(solved()), 10);
  assert.equal(pointsFor(solved({ difficulty: "Hard", pins: 1 })), 60);
  assert.equal(pointsFor(solved({ difficulty: "Hard", pins: 2 })), 40);
  assert.equal(pointsFor(solved({ hints: 2 })), 6);
  assert.equal(pointsFor(solved({ hints: 9 })), 4);
});

test("levels start where they say", () => {
  assert.deepEqual(levelFor(0), { level: 1, from: 0, to: 50 });
  assert.equal(levelFor(49).level, 1);
  assert.deepEqual(levelFor(50), { level: 2, from: 50, to: 150 });
  assert.equal(levelFor(150).level, 3);
});

test("the streak survives until the end of the next day", () => {
  const streak = (...days: number[]) => summarize(days.map((d) => solved({ solvedAt: daysAgo(d) })), now).streak;
  assert.equal(streak(), 0);
  assert.equal(streak(0), 1);
  assert.equal(streak(1, 2), 2);
  assert.equal(streak(2, 3), 0);
  assert.equal(streak(0, 0, 1, 3), 2);
  assert.equal(summarize([1, 5, 6, 7].map((d) => solved({ solvedAt: daysAgo(d) })), now).longestStreak, 3);
});

test("accuracy only counts bugs that were pinned", () => {
  assert.equal(summarize([solved()], now).accuracy, null);
  const stats = summarize([solved(), solved({ pins: 1 }), solved({ pins: 3 })], now);
  assert.equal(stats.accuracy, 0.5);
});

test("the activity grid is whole weeks from Monday and ends today", () => {
  const { activity } = summarize([solved()], now); // a Sunday
  assert.equal(activity.length, 126);
  assert.equal(new Date(activity[0].day).getUTCDay(), 1);
  assert.deepEqual(activity.at(-1), { day: "2027-01-10", count: 1 });
});

test("suggests an untouched skill first, then the one missed most", () => {
  assert.notEqual(weakestSkill(summarize([solved()], now)), "logic");
  const all = (["logic", "boundary", "data", "state", "async", "time", "resource", "security"] as const).map(
    (skill) => solved({ skill, pins: skill === "async" ? 4 : 1 }),
  );
  assert.equal(weakestSkill(summarize(all, now)), "async");
});

test("the daily bug is the same all day and visits every bug once", () => {
  assert.equal(dailySlug(new Date("2027-01-10T00:00:00Z")), dailySlug(new Date("2027-01-10T23:59:59Z")));
  const total = Object.values(PRACTICE).flat().length;
  const seen = new Set(Array.from({ length: total }, (_, i) => dailySlug(daysAgo(-i))));
  assert.equal(seen.size, total);
  const moduleOf = (slug: string) => slug.replace(/-\d+$/, "");
  assert.notEqual(moduleOf(dailySlug(now)), moduleOf(dailySlug(daysAgo(1))));
});

test("practice skips bugs that are already fixed", async () => {
  const bugs = (await practiceBugs()).filter((bug) => bug.skill === "async");
  const [last, ...rest] = bugs;
  const done = new Set(rest.map((bug) => bug.slug));
  assert.equal(pickBug(await practiceBugs(), done, "async").slug, last.slug);
  assert.equal(pickBug(bugs, new Set(bugs.map((bug) => bug.slug))).skill, "async");
});

test("diff finds added, removed and changed lines", () => {
  const types = (a: string, b: string) => diffLines(a, b).map(({ type }) => type[0]).join("");
  assert.equal(types("a\nb\nc", "a\nb\nc"), "sss");
  assert.equal(types("a\nb\nc", "a\nx\nc"), "sras");
  assert.equal(types("a\nc", "a\nb\nc"), "sas");
  assert.deepEqual(changedLines("a\nb\nc\nd", "a\nB\nC\nd"), [2, 3]);
  assert.deepEqual(changedLines("a\nc", "a\nb\nc"), [1, 1]);
});

test("finds the original line after edits above it", () => {
  const before = "one\ntwo\nthree\nfour";
  const after = "log()\none\ntwo\nlog()\nthree\nfour";
  assert.equal(originalLine(before, after, 5), 3);
  assert.equal(originalLine(before, after, 4), 2);
  assert.equal(originalLine(before, before, 4), 4);
});

test("a bug that went badly comes back after 2 days, then 7, then 21, and then not at all", () => {
  let state = nextReview({ reviewAt: null, reviewStep: 0 }, false, now);
  const waits = [];
  while (state.reviewAt) {
    waits.push((state.reviewAt.getTime() - now.getTime()) / 86_400_000);
    state = nextReview(state, true, now);
  }
  assert.deepEqual(waits, [2, 7, 21]);
  // Missing it again starts from the beginning, and a clean first time never comes back.
  assert.equal(nextReview({ reviewAt: now, reviewStep: 2 }, false, now).reviewStep, 0);
  assert.equal(nextReview({ reviewAt: null, reviewStep: 0 }, true, now).reviewAt, null);
});

test("weeks start on Monday, in UTC", () => {
  assert.equal(weekNumber(new Date("2027-01-04T00:00:00Z")), weekNumber(new Date("2027-01-10T23:59:59Z")));
  assert.equal(weekNumber(new Date("2027-01-11T00:00:00Z")), weekNumber(now) + 1);
});
