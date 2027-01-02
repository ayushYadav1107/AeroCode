// run: npm test
// Runs the real server actions against an in-memory stand-in for Prisma.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

type Row = Record<string, unknown>;
type Args = { where: Row; data: Row; create: Row; update: Row };

const world = { user: null as { id: string } | null, tables: {} as Record<string, Row[]> };

function table(name: string) {
  const rows = () => (world.tables[name] ??= []);
  const fits = (row: Row, where: Row) => Object.entries(where).every(([key, value]) => row[key] === value);
  const find = ({ where }: Args) => rows().find((row) => fits(row, where)) ?? null;
  const must = (args: Args) => {
    const row = find(args);
    if (!row) throw new Error("P2025: record not found");
    return row;
  };
  const change = (row: Row, data: Row) => {
    for (const [key, value] of Object.entries(data)) {
      const step = (value as { increment?: number } | null)?.increment;
      row[key] = step ? (row[key] as number) + step : value;
    }
    return { ...row };
  };
  return {
    findUnique: async (args: Args) => find(args) && { ...find(args), user: { id: find(args)!.userId, name: "Ann" } },
    findUniqueOrThrow: async (args: Args) => ({ ...must(args) }),
    findMany: async () => rows().filter((row) => row.solvedAt),
    create: async ({ data }: Args) => {
      const defaults =
        name === "attempt"
          ? { edits: "{}", hints: 0, pins: 0, found: false, done: false, chat: [], events: [], startedAt: new Date(), solvedAt: null }
          : { id: "s1" };
      rows().push({ ...defaults, ...data });
      return { ...rows().at(-1) };
    },
    update: async (args: Args) => change(must(args), args.data),
    updateMany: async ({ where, data }: Args) => {
      const matching = rows().filter((row) => fits(row, where));
      matching.forEach((row) => change(row, data));
      return { count: matching.length };
    },
    upsert: async (args: Args) => {
      const row = find(args);
      if (row) return change(row, args.update);
      rows().push({ ...args.create });
      return args.create;
    },
    delete: async (args: Args) => {
      const row = must(args);
      world.tables[name] = rows().filter((other) => other !== row);
    },
  };
}

Object.assign(globalThis, {
  __stubs: {
    "@/features/auth/actions": "export const currentUser = globalThis.__currentUser",
    "@/lib/db": "export const db = globalThis.__db",
    "next/cache": "export const revalidatePath = () => {}",
    "next/navigation": "export const redirect = (url) => { throw new Error('redirect ' + url) }",
  },
  __currentUser: async () => world.user,
  __db: { attempt: table("attempt"), sharedChallenge: table("shared"), rateLimit: table("limit") },
});

const actions = await import("./index.ts");
const { findChallenge, toState } = await import("../libs/store.ts");

const SLUG = "stuck-uploads";
const { challenge, answer } = (await findChallenge(SLUG))!;
const fixed = { edits: { [answer.file]: answer.fixed }, seconds: 42, runs: 2, events: [] };
const attempt = () => world.tables.attempt[0];
const broken = challenge.files[answer.file];

beforeEach(() => {
  world.user = { id: "ann" };
  world.tables = {};
});

test("every action refuses signed-out callers", async () => {
  world.user = null;
  for (const call of [
    () => actions.saveProgress(SLUG, fixed),
    () => actions.showHint(SLUG),
    () => actions.pinLine(SLUG, answer.file, 1, broken),
    () => actions.finish(SLUG, fixed),
    () => actions.tryAgain(SLUG),
    () => actions.startPractice(),
    () => actions.startReview(SLUG),
    () => actions.shareChallenge(shared),
    () => actions.deleteShared("s1"),
  ]) {
    await assert.rejects(call, /signed in/);
  }
  assert.deepEqual(world.tables, {});
});

test("keeps edits to the challenge's own files and drops everything else", async () => {
  const edits = { [answer.file]: "mine", [challenge.testFile]: "", "src/other.js": "x", "../../etc": "x" };
  await actions.saveProgress(SLUG, { ...fixed, edits });
  assert.deepEqual(JSON.parse(attempt().edits as string), { [answer.file]: "mine" });
});

test("doesn't accept more time than has passed, or broken numbers", async () => {
  await actions.saveProgress(SLUG, { ...fixed, seconds: 1e9, runs: NaN });
  assert.ok((attempt().seconds as number) <= 121);
  assert.equal(attempt().runs, 0);
});

test("hints come one at a time and the answer only after the fix", async () => {
  assert.equal((await actions.showHint(SLUG)).length, 1);
  assert.equal((await actions.showHint(SLUG)).length, 2);
  assert.equal(toState(attempt() as never, answer).review, null);

  const { review } = await actions.finish(SLUG, fixed);
  assert.equal(review.fixed, answer.fixed);
  assert.ok(toState(attempt() as never, answer).review);
});

test("pinning tells the right line from the right file", async () => {
  const other = Object.keys(challenge.files).find((file) => file !== answer.file)!;
  const [line] = answer.lines;
  assert.equal((await actions.pinLine(SLUG, other, 1, challenge.files[other])).verdict, "wrong");
  assert.equal((await actions.pinLine(SLUG, answer.file, 1, broken)).verdict, "near");
  // Someone added two lines at the top, so the bug moved down.
  const moved = await actions.pinLine(SLUG, answer.file, line + 2, `// a\n// b\n${broken}`);
  assert.deepEqual(moved, { verdict: "right", pins: 3 });
  // Further guesses don't count once it is found.
  assert.equal((await actions.pinLine(SLUG, answer.file, 1, broken)).pins, 3);
});

test("only the first fix counts", async () => {
  await actions.pinLine(SLUG, answer.file, answer.lines[0], broken);
  const first = await actions.finish(SLUG, fixed);
  assert.equal(first.points, 60);
  assert.equal(attempt().solvedPins, 1);

  await actions.tryAgain(SLUG);
  assert.equal(attempt().done, false);
  assert.equal(attempt().edits, "{}");
  await actions.showHint(SLUG);
  const second = await actions.finish(SLUG, { ...fixed, seconds: 1 });
  assert.equal(second.points, 0);
  assert.equal(attempt().solvedSeconds, 42);
  assert.equal(attempt().solvedHints, 0);
});

test("a bug that took a hint comes back, until it is found cleanly", async () => {
  await actions.showHint(SLUG);
  assert.equal((await actions.finish(SLUG, fixed)).backIn, 2);
  await assert.rejects(actions.startReview(SLUG), /redirect \/challenges\/stuck-uploads/);
  assert.equal((await actions.finish(SLUG, fixed)).backIn, 7);

  await actions.tryAgain(SLUG);
  await actions.pinLine(SLUG, answer.file, 1, broken); // the wrong line
  assert.equal((await actions.finish(SLUG, fixed)).backIn, 2);
});

test("a bug found cleanly the first time doesn't come back", async () => {
  await actions.pinLine(SLUG, answer.file, answer.lines[0], broken);
  assert.equal((await actions.finish(SLUG, fixed)).backIn, null);
});

test("starting over can't be used to wipe hints before the first fix", async () => {
  await actions.showHint(SLUG);
  await actions.tryAgain(SLUG);
  assert.equal(attempt().hints, 1);
});

test("asking the coach counts as a hint", async () => {
  await actions.saveProgress(SLUG, fixed);
  attempt().chat = [{ role: "user", content: "help" }];
  assert.equal((await actions.finish(SLUG, fixed)).result.hints, 1);
});

test("an unchanged project can't be finished", async () => {
  await assert.rejects(actions.finish(SLUG, { ...fixed, edits: { [answer.file]: broken } }), /Nothing was changed/);
});

const shared = {
  title: "My bug",
  report: "It stopped working on Tuesday.",
  explanation: "",
  skill: "logic" as const,
  difficulty: "Easy" as const,
  fileName: "thing.js",
  broken: "export const ok = false;\n",
  fixed: "export const ok = true;\n",
  tests: "// tests",
};

test("shared challenges are checked before they are saved", async () => {
  for (const change of [
    { title: "x" },
    { report: "short" },
    { skill: "nope" },
    { skill: "constructor" },
    { difficulty: "Trivial" },
    { fileName: "../thing.js" },
    { fixed: shared.broken },
    { tests: " " },
    { broken: "x".repeat(100_001) },
  ]) {
    const result = await actions.shareChallenge({ ...shared, ...change } as typeof shared);
    assert.ok("error" in result, JSON.stringify(change).slice(0, 60));
  }
  assert.equal(world.tables.shared, undefined);
  assert.deepEqual(await actions.shareChallenge(shared), { slug: "shared-s1" });
});

test("your own challenge gives you no points, but gives them to others", async () => {
  await actions.shareChallenge(shared);
  const done = { ...fixed, edits: { "src/thing.js": shared.fixed } };
  assert.equal((await actions.finish("shared-s1", done)).points, 0);
  world.user = { id: "bob" };
  assert.equal((await actions.finish("shared-s1", done)).points, 10);
});

test("only the author can delete a shared challenge", async () => {
  await actions.shareChallenge(shared);
  world.user = { id: "mallory" };
  await assert.rejects(actions.deleteShared("s1"));
  world.user = { id: "ann" };
  await actions.deleteShared("s1");
  assert.equal(await findChallenge("shared-s1"), null);
});

test("practice opens a bug of the chosen kind", async () => {
  await assert.rejects(actions.startPractice("async"), /^Error: redirect \/challenges\/practice-/);
});
