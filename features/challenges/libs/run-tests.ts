import type { WebContainer } from "@webcontainer/api";
import type { Challenge, TestResult } from "../types";
import { guardLoops } from "./plant-bug";
import { REPLAY_FILE, type Replay } from "./replay";
import { allPassed, parseResults, projectFiles, recordArgs, recordedFiles, RESULTS_FILE, testArgs } from "./test-project";

// Generous, because a run that takes 2 seconds can take over 10 on a busy computer.
export const TIMEOUT_SECONDS = 30;
const MAX_OUTPUT = 20_000;

export interface RunResult {
  tests: TestResult[];
  passed: boolean;
  /** The code never finished. It may still be running, so restart the container. */
  timedOut: boolean;
  /** Whatever the code printed, plus the crash message if it never got to the tests. */
  output: string;
}

/** Makes endless loops fail at once. Without this, the only way to stop one is to restart everything. */
function withGuards(files: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(files).map(([file, text]) => {
      if (!file.startsWith("src/")) return [file, text];
      try {
        return [file, guardLoops(text)];
      } catch {
        // It has a syntax error. Node explains those better than we could.
        return [file, text];
      }
    }),
  );
}

/** Where the terminal opens. Its own folder, because the container is shared with any open playground. */
export const challengeFolder = ({ slug }: Pick<Challenge, "slug">) => `challenges/${slug}`;

export async function writeFiles(instance: WebContainer, dir: string, files: Record<string, string>) {
  for (const [file, content] of Object.entries(files)) {
    const target = `${dir}/${file}`;
    await instance.fs.mkdir(target.slice(0, target.lastIndexOf("/")), { recursive: true });
    await instance.fs.writeFile(target, content);
  }
}

type Runnable = Pick<Challenge, "slug" | "files" | "testFile">;

/** Runs Node in `dir` and waits for it. The exit code is null when it took too long. */
async function runNode(instance: WebContainer, dir: string, args: string[], timeoutSeconds: number) {
  const node = await instance.spawn("node", args, { cwd: dir, env: { NO_COLOR: "1" } });

  let output = "";
  const printed = node.output
    .pipeTo(
      new WritableStream({
        write(chunk) {
          output = (output + chunk).slice(-MAX_OUTPUT);
        },
      }),
    )
    .catch(() => {});

  // Don't kill the process and wait for it to exit: kill() can't stop a tight loop.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeUp = new Promise<null>((resolve) => {
    timer = setTimeout(resolve, timeoutSeconds * 1000, null);
  });
  const exitCode = await Promise.race([node.exit, timeUp]);
  clearTimeout(timer);
  if (exitCode !== null) await printed;
  return { exitCode, output };
}

export async function runTests(
  instance: WebContainer,
  challenge: Runnable,
  edits: Record<string, string>,
  timeoutSeconds = TIMEOUT_SECONDS,
): Promise<RunResult> {
  // Separate from the folder the terminal is in, because these files are changed below.
  const dir = `challenges/.runs/${challenge.slug}`;
  await instance.fs.rm(`${dir}/${RESULTS_FILE}`, { force: true });
  await writeFiles(instance, dir, withGuards(projectFiles(challenge, edits)));

  const { exitCode, output } = await runNode(instance, dir, testArgs(challenge), timeoutSeconds);
  if (exitCode === null) return { tests: [], passed: false, timedOut: true, output };

  // The file is missing when the code stops Node before any test runs.
  const report = await instance.fs.readFile(`${dir}/${RESULTS_FILE}`, "utf-8").catch(() => "");
  const tests = parseResults(report);
  return { tests, passed: allPassed(tests, exitCode), timedOut: false, output };
}

/** Runs one test and notes everything it does. Null if it took too long. */
export async function recordTest(
  instance: WebContainer,
  challenge: Runnable,
  edits: Record<string, string>,
  testName: string,
): Promise<Replay | null> {
  const dir = `challenges/.replays/${challenge.slug}`;
  await instance.fs.rm(`${dir}/${REPLAY_FILE}`, { force: true });
  await writeFiles(instance, dir, recordedFiles(projectFiles(challenge, edits)));

  const { exitCode } = await runNode(instance, dir, recordArgs(challenge, testName), TIMEOUT_SECONDS);
  return exitCode === null ? null : JSON.parse(await instance.fs.readFile(`${dir}/${REPLAY_FILE}`, "utf-8"));
}
