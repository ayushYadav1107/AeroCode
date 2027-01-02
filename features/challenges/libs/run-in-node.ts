// For tests and scripts only. Visitors' code runs in their own browser (run-tests.ts).
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";
import { allPassed, parseResults, projectFiles, recordArgs, recordedFiles, RESULTS_FILE, testArgs } from "./test-project";
import type { Challenge } from "../types";
import { REPLAY_FILE, type Replay } from "./replay";

export async function runInNode(
  challenge: Pick<Challenge, "files" | "testFile">,
  edits: Record<string, string> = {},
  timeout = 20_000,
  /** Runs only this test, and records it. */
  record?: string,
) {
  const dir = await mkdtemp(path.join(tmpdir(), "aerocode-challenge-"));
  try {
    const files = projectFiles(challenge, edits);
    for (const [file, content] of Object.entries(record ? recordedFiles(files) : files)) {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await writeFile(path.join(dir, file), content);
    }

    // Node marks its own test children with this variable and changes their output.
    const env = { ...process.env, NODE_TEST_CONTEXT: undefined };
    const args = record ? recordArgs(challenge, record) : testArgs(challenge);
    const exitCode = await new Promise<number>((resolve) => {
      execFile(process.execPath, args, { cwd: dir, env, timeout }, (error) =>
        resolve(error ? Number(error.code) || 1 : 0),
      );
    });

    // The file is missing when the code stops Node before any test runs.
    const report = await readFile(path.join(dir, RESULTS_FILE), "utf8").catch(() => "");
    const tests = parseResults(report);
    const replay: Replay | undefined = record && JSON.parse(await readFile(path.join(dir, REPLAY_FILE), "utf8"));
    return { tests, passed: allPassed(tests, exitCode), replay };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Runs `job` for every item, a few at a time. */
export async function inParallel<T, R>(items: T[], job: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await job(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.ceil(availableParallelism() / 2) }, worker));
  return results;
}
