import type { Challenge, TestResult } from "../types";
import { addRecording, RECORDER, RECORDER_FILE } from "./replay";

export const RESULTS_FILE = "results.jsonl";

// Results go to a file so that anything the code under test prints can't be
// mistaken for them.
const REPORTER = `
export default async function* report(events) {
  for await (const { type, data } of events) {
    if (type !== "test:pass" && type !== "test:fail") continue;
    const error = data.details?.error;
    yield JSON.stringify({
      name: data.name,
      ok: type === "test:pass",
      error: error && String(error.cause?.message ?? error.message),
    }) + "\\n";
  }
}
`;

/** Arguments for `node`. Works without `npm install`, so a run takes about a second. */
export function testArgs(challenge: Pick<Challenge, "testFile">): string[] {
  return [
    "--test-reporter=./reporter.mjs",
    `--test-reporter-destination=${RESULTS_FILE}`,
    challenge.testFile,
  ];
}

/** Every file a run needs. The tests always come from the challenge, never from the edits. */
export function projectFiles(
  challenge: Pick<Challenge, "files" | "testFile">,
  edits: Record<string, string>,
): Record<string, string> {
  return {
    ...challenge.files,
    ...edits,
    [challenge.testFile]: challenge.files[challenge.testFile],
    "package.json": '{ "type": "module" }',
    "reporter.mjs": REPORTER,
  };
}

export function parseResults(report: string): TestResult[] {
  return report
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

export function allPassed(tests: TestResult[], exitCode: number): boolean {
  return exitCode === 0 && tests.length > 0 && tests.every((test) => test.ok);
}

/** The same project with everything it does written down. Only runs the one test. */
export function recordedFiles(files: Record<string, string>): Record<string, string> {
  const recorded = Object.entries(files).map(([file, text]) => [
    file,
    /^(src|test)\//.test(file) ? addRecording(text, file) : text,
  ]);
  return { ...Object.fromEntries(recorded), [RECORDER_FILE]: RECORDER };
}

export function recordArgs(challenge: Pick<Challenge, "testFile">, testName: string): string[] {
  const pattern = testName.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
  // Tests inside a describe() are matched by the names around them too.
  return ["--import", `./${RECORDER_FILE}`, "--test-name-pattern", `(^| )${pattern}$`, ...testArgs(challenge)];
}
