// run: npm test
// Runs the real server actions against an in-memory stand-in for Prisma.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { excerptAround } from "@/features/challenges/libs/excerpt";
import type { PracticeBug } from "@/features/challenges/libs/practice";
import { pickRound } from "./libs";

type Round = { id: string; bugs: string[]; answered: number; score: number; misses: number; best: number; startedAt: Date };
const world = {
  user: { id: "ann" } as { id: string } | null,
  round: null as Round | null,
  reviews: [] as { id: string; reviewAt: Date }[],
};

Object.assign(globalThis, {
  __stubs: {
    "@/features/auth/actions": "export const currentUser = globalThis.__currentUser",
    "@/lib/db": "export const db = globalThis.__db",
    "next/cache": "export const revalidatePath = () => {}",
    "next/navigation": "export const redirect = () => {}",
  },
  __currentUser: async () => world.user,
  __db: {
    speedRound: {
      upsert: async ({ create, update }: { create: Round; update: Round }) => {
        world.round = world.round ? { ...world.round, ...update } : { ...create, best: 0 };
      },
      findFirst: async () => world.round && { ...world.round },
      updateMany: async ({ where, data }: { where: Partial<Round>; data: Partial<Round> }) => {
        const isSame = world.round!.answered === where.answered && world.round!.startedAt === where.startedAt;
        if (isSame) Object.assign(world.round!, data);
        return { count: isSame ? 1 : 0 };
      },
    },
    attempt: { upsert: async ({ create }: { create: { id: string; reviewAt: Date } }) => world.reviews.push(create) },
  },
});

const { guessLine, startRound } = await import("./actions");
const { readChallenge } = await import("@/features/challenges/libs/load");

/** The first line of the bug being shown, and one that is nowhere near it. */
async function lines() {
  const { answer } = (await readChallenge(world.round!.bugs[world.round!.answered]))!;
  return { right: answer.lines[0], wrong: answer.lines[1] + 50 };
}

beforeEach(() => {
  Object.assign(world, { user: { id: "ann" }, round: null, reviews: [] });
});

test("refuses signed-out callers", async () => {
  world.user = null;
  await assert.rejects(startRound, /signed in/);
  await assert.rejects(() => guessLine(1), /signed in/);
});

test("the puzzle shows the bug but doesn't say where it is", async () => {
  const puzzle = await startRound();
  assert.deepEqual(Object.keys(puzzle).sort(), ["about", "code", "file", "firstLine", "test", "title"]);
  const { right } = await lines();
  assert.ok(right >= puzzle.firstLine && right <= puzzle.firstLine + puzzle.code.length);
});

test("counts hits and misses, and ends after three misses", async () => {
  await startRound();
  assert.equal((await guessLine((await lines()).right))!.score, 1);
  for (const misses of [1, 2, 3]) {
    const missed = world.round!.bugs[world.round!.answered];
    const result = (await guessLine((await lines()).wrong))!;
    assert.equal(result.misses, misses);
    assert.equal(result.solution.right, false);
    assert.equal(result.next === undefined, misses === 3);
    assert.equal(world.reviews.at(-1)!.id, `ann:${missed}`);
  }
  assert.equal(await guessLine(1), null);
  assert.equal(world.round!.best, 1);
});

test("the server keeps the time", async () => {
  await startRound();
  world.round!.startedAt = new Date(Date.now() - 184_000);
  assert.equal(await guessLine((await lines()).right), null);
  assert.equal(world.round!.score, 0);
});

test("two guesses at once count as one", async () => {
  await startRound();
  const { right } = await lines();
  const results = await Promise.allSettled([guessLine(right), guessLine(right)]);
  assert.equal(results.filter(({ status }) => status === "fulfilled").length, 1);
  assert.equal(world.round!.score, 1);
});

test("a worse round keeps the best score", async () => {
  await startRound();
  await guessLine((await lines()).right);
  await startRound();
  await guessLine((await lines()).wrong);
  assert.deepEqual([world.round!.score, world.round!.best], [0, 1]);
});

test("rounds start easy, and never show the same project twice in a row", () => {
  const all = Array.from({ length: 60 }, (_, i) => ({
    slug: String(i),
    title: i % 2 ? `Easy project ${i}` : `Project ${i % 5}`,
    difficulty: i % 2 ? "Easy" : "Medium",
    shown: [1, i === 7 ? 90 : 20],
  })) as PracticeBug[];
  const round = pickRound(all).map((slug) => all[Number(slug)]);
  assert.equal(new Set(round).size, 50);
  assert.ok(round.slice(0, 4).every(({ difficulty }) => difficulty === "Easy"));
  assert.ok(round.every(({ title }, i) => i === 0 || title !== round[i - 1].title));
  assert.ok(!round.some(({ slug }) => slug === "7"), "too long to read with a clock running");
});

test("shows the function around a line, but never a tiny one", () => {
  const body = Array.from({ length: 10 }, (_, i) => `    step(${i});`);
  const source = ["let a;", "", "// Does it all.", "function big() {", "  const tiny = () => {", "    go();", "  };", ...body, "}", "let b;", ""].join("\n");
  assert.deepEqual(excerptAround(source, 6), [3, 18]);
  assert.deepEqual(excerptAround(source, 1), [1, 19]);
});
