import type { WebContainer } from "@webcontainer/api";
import type { TestResult } from "../types";
import { ENDLESS, findBugs, plantBug, type PlantedBug } from "./plant-bug";
import { runTests } from "./run-tests";

export interface OwnProject {
  fileName: string;
  code: string;
  tests: string;
}

export interface CaughtBug extends PlantedBug {
  broken: string;
  failing: number;
  total: number;
}

const ENOUGH = 8;
const MOST_TRIES = 40;
const AT_ONCE = 3;
const SECONDS = 20;

/** Runs someone's own tests against one version of their code. */
export function runOwn(instance: WebContainer, { fileName, tests }: OwnProject, code: string, lane = 0) {
  const testFile = `test/${fileName.replace(/\.js$/, ".test.js")}`;
  const files = { [`src/${fileName}`]: code, [testFile]: tests };
  return runTests(instance, { slug: `new-${lane}`, files, testFile }, {}, SECONDS);
}

export const isEndless = (tests: TestResult[]) => tests.some((test) => test.error?.includes(ENDLESS));

/** Plants bugs in random order and reports each one that some, but not all, tests catch. */
export async function searchBugs(
  instance: WebContainer,
  project: OwnProject,
  /** How many tests report back when nothing is broken. */
  testCount: number,
  onProgress: (caught: CaughtBug[], tried: number) => void,
  signal: AbortSignal,
): Promise<CaughtBug[]> {
  const untried = findBugs(project.code)
    .map((bug) => ({ bug, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, MOST_TRIES);
  const caught: CaughtBug[] = [];
  let tried = 0;

  const worker = async (lane: number) => {
    while (untried.length > 0 && caught.length < ENOUGH && !signal.aborted) {
      const { bug } = untried.pop()!;
      const broken = plantBug(project.code, bug);
      const { tests } = await runOwn(instance, project, broken, lane);
      const failing = tests.filter((test) => !test.ok).length;
      const finished = tests.length === testCount && !isEndless(tests);
      if (finished && failing > 0 && failing < testCount) {
        caught.push({ ...bug, broken, failing, total: testCount });
      }
      tried += 1;
      onProgress([...caught].sort((a, b) => a.line - b.line), tried);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, (_, lane) => worker(lane)));
  return caught;
}
