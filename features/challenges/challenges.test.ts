// A challenge is only fair if its bug is real and its fix works. This runs each one
// with the same command the browser uses, once broken and once fixed.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { CHALLENGE_SLUGS, getChallenge, readChallenge } from "./libs/load";
import { allPassed, parseResults, projectFiles, RESULTS_FILE, testArgs } from "./libs/test-project";
import type { Challenge } from "./types";

async function run(challenge: Challenge, edits: Record<string, string> = {}) {
  const dir = await mkdtemp(path.join(tmpdir(), "aerocode-challenge-"));
  try {
    for (const [file, content] of Object.entries(projectFiles(challenge, edits))) {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await writeFile(path.join(dir, file), content);
    }

    // Node marks its own test children with this variable and changes their output.
    const env = { ...process.env, NODE_TEST_CONTEXT: undefined };
    const exitCode = await new Promise<number>((resolve) => {
      execFile(process.execPath, testArgs(challenge), { cwd: dir, env, timeout: 20_000 }, (error) =>
        resolve(error ? Number(error.code) || 1 : 0),
      );
    });

    // The file is missing when the code stops Node before any test runs.
    const report = await readFile(path.join(dir, RESULTS_FILE), "utf8").catch(() => "");
    const tests = parseResults(report);
    return { tests, passed: allPassed(tests, exitCode) };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("challenges", { concurrency: true }, async (t) => {
  await Promise.all(
    CHALLENGE_SLUGS.map((slug) =>
      t.test(slug, async () => {
        const { fix, challenge } = await readChallenge(slug);
        const source = challenge.files[fix.file];
        assert.equal(source.split(fix.find).length, 2, "the fix must match exactly one place");

        const [broken, fixed] = await Promise.all([
          run(challenge),
          run(challenge, { [fix.file]: source.replace(fix.find, () => fix.replace) }),
        ]);

        assert.equal(broken.passed, false);
        assert.ok(broken.tests.some((result) => !result.ok), "the bug must fail a test");
        assert.ok(broken.tests.some((result) => result.ok), "some tests must still pass");
        assert.deepEqual(fixed.tests.filter((result) => !result.ok), []);
        assert.equal(fixed.passed, true);
        assert.equal(fixed.tests.length, broken.tests.length);
      }),
    ),
  );
});

test("editing the test file does not solve a challenge", async () => {
  const challenge = (await getChallenge(CHALLENGE_SLUGS[0]))!;
  const { passed } = await run(challenge, { [challenge.testFile]: "" });
  assert.equal(passed, false);
});

test("code that exits before the tests run does not solve a challenge", async () => {
  const challenge = (await getChallenge(CHALLENGE_SLUGS[0]))!;
  const { passed } = await run(challenge, { "src/money.js": "process.exit(0);" });
  assert.equal(passed, false);
});

test("only known challenges load, and the fix is not included", async () => {
  assert.equal(await getChallenge("../package.json"), null);
  assert.equal("fix" in (await getChallenge(CHALLENGE_SLUGS[0]))!, false);
});
