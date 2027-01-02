// A challenge is only fair if its bug is real and its fix works. This runs each one
// with the same command the browser uses, once broken and once fixed.
import assert from "node:assert/strict";
import test from "node:test";
import { CHALLENGE_SLUGS, PRACTICE, readChallenge } from "./libs/load";
import { runInNode } from "./libs/run-in-node";
import { SKILLS } from "./skills";

const load = async (slug: string) => (await readChallenge(slug))!;

test("challenges", { concurrency: true }, async (t) => {
  await Promise.all(
    CHALLENGE_SLUGS.map((slug) =>
      t.test(slug, async () => {
        const { challenge, answer } = await load(slug);
        const source = challenge.files[answer.file];
        assert.notEqual(answer.fixed, source, "the fix must change something");
        assert.ok(challenge.skill in SKILLS, "the skill must be on the list");
        assert.equal(challenge.hintCount, 3);

        const [broken, fixed] = await Promise.all([
          runInNode(challenge),
          runInNode(challenge, { [answer.file]: answer.fixed }),
        ]);

        assert.equal(broken.passed, false);
        assert.ok(broken.tests.some((result) => !result.ok), "the bug must fail a test");
        assert.ok(broken.tests.some((result) => result.ok), "some tests must still pass");
        assert.deepEqual(fixed.tests.filter((result) => !result.ok), []);
        assert.equal(fixed.passed, true);
        assert.equal(fixed.tests.length, broken.tests.length);

        // Stepping through the failing test must show the same failure.
        const failing = broken.tests.find((result) => !result.ok)!;
        const { tests, replay } = await runInNode(challenge, {}, undefined, failing.name);
        assert.deepEqual(tests, [failing]);
        assert.ok(replay!.steps.length > 5);
      }),
    ),
  );
});

// Whether the tests catch each one is checked by `npm run practice:build -- --check`.
test("every practice bug loads, with its line inside the file", async () => {
  for (const [name, ids] of Object.entries(PRACTICE)) {
    assert.ok(ids.length > 0, `${name} has no bugs`);
    for (const id of ids) {
      const { challenge, answer } = await load(`practice-${name}-${id}`);
      const broken = challenge.files[answer.file];
      const [first, last] = answer.lines;
      assert.notEqual(broken, answer.fixed);
      assert.ok(first >= 1 && last >= first && last <= broken.split("\n").length);
    }
  }
});

test("editing the test file does not solve a challenge", async () => {
  const { challenge } = await load(CHALLENGE_SLUGS[0]);
  const { passed } = await runInNode(challenge, { [challenge.testFile]: "" });
  assert.equal(passed, false);
});

test("code that exits before the tests run does not solve a challenge", async () => {
  const { challenge } = await load(CHALLENGE_SLUGS[0]);
  const { passed } = await runInNode(challenge, { "src/money.js": "process.exit(0);" });
  assert.equal(passed, false);
});

test("unknown names don't load", async () => {
  for (const slug of ["../package.json", "practice-nope-1", "practice-lru-cache-9999", "practice-constructor-0"]) {
    assert.equal(await readChallenge(slug), null);
  }
});

test("what the browser gets doesn't include the answer", async () => {
  for (const slug of [CHALLENGE_SLUGS[0], "practice-lru-cache-0"]) {
    const { challenge, answer } = await load(slug);
    const sent = JSON.stringify(challenge);
    for (const secret of ["fix", "hints", "explanation"]) assert.equal(secret in challenge, false);
    for (const hint of answer.hints) assert.equal(sent.includes(hint), false);
  }
});
