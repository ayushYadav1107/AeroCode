import type { WebContainer } from "@webcontainer/api";
import type { Challenge, TestResult } from "../types";
import { allPassed, parseResults, projectFiles, RESULTS_FILE, testArgs } from "./test-project";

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

export async function runTests(
  instance: WebContainer,
  challenge: Challenge,
  edits: Record<string, string>,
): Promise<RunResult> {
  // A folder of its own, because the container is shared with any open playground.
  const dir = `challenges/${challenge.slug}`;
  await instance.fs.rm(dir, { recursive: true, force: true });

  for (const [file, content] of Object.entries(projectFiles(challenge, edits))) {
    const target = `${dir}/${file}`;
    await instance.fs.mkdir(target.slice(0, target.lastIndexOf("/")), { recursive: true });
    await instance.fs.writeFile(target, content);
  }

  const node = await instance.spawn("node", testArgs(challenge), {
    cwd: dir,
    env: { NO_COLOR: "1" },
  });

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
    timer = setTimeout(resolve, TIMEOUT_SECONDS * 1000, null);
  });
  const exitCode = await Promise.race([node.exit, timeUp]);
  clearTimeout(timer);
  if (exitCode === null) return { tests: [], passed: false, timedOut: true, output };

  await printed;

  // The file is missing when the code stops Node before any test runs.
  const report = await instance.fs.readFile(`${dir}/${RESULTS_FILE}`, "utf-8").catch(() => "");
  const tests = parseResults(report);

  return { tests, passed: allPassed(tests, exitCode), timedOut: false, output };
}
