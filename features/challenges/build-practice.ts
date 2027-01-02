// run: npm run practice:build    (add -- --check to compare instead of writing)
// Plants every possible bug in every practice module and keeps the ones the
// module's tests catch. Run it after changing anything in practice/ or plant-bug.ts.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { readModule } from "./libs/load";
import { findBugs, plantBug } from "./libs/plant-bug";
import { inParallel, runInNode } from "./libs/run-in-node";

const MANIFEST = "practice/bugs.json";

const names = (await readdir("practice", { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const modules = await Promise.all(names.map(async (name) => ({ name, ...(await readModule(name)) })));

const testCounts = await inParallel(modules, async (module) => {
  const { passed, tests } = await runInNode(module);
  if (passed) return tests.length;
  const failed = tests.filter((test) => !test.ok).map((test) => `  ${test.name}: ${test.error}`);
  throw new Error(`practice/${module.name} fails its own tests:\n${failed.join("\n")}`);
});

const jobs = modules.flatMap((module) => {
  const source = module.files[module.file];
  return findBugs(source).map((bug) => ({ module, source, bug }));
});

const kept: Record<string, Record<number, string>> = Object.fromEntries(names.map((name) => [name, {}]));
const results = await inParallel(jobs, ({ module, source, bug }) =>
  runInNode(module, { [module.file]: plantBug(source, bug) }, 8_000),
);

jobs.forEach(({ module, source, bug }, i) => {
  const { tests, passed } = results[i];
  // With a bug that hangs or crashes, some tests never report back.
  const finished = tests.length === testCounts[modules.indexOf(module)];
  // A bug no test notices isn't a bug, and one that breaks everything is no puzzle.
  const failing = tests.find((test) => !test.ok);
  if (finished && failing && tests.some((test) => test.ok)) {
    kept[module.name][bug.id] = failing.name;
  } else if (passed && process.argv.includes("--missed")) {
    const before = source.slice(bug.start, bug.end).trim();
    console.log(`missed ${module.name}:${bug.line} ${bug.rule}: ${before} -> ${bug.replacement}`);
  }
});

const total = Object.values(kept).flatMap(Object.keys).length;
console.log(`Kept ${total} of ${jobs.length} bugs in ${names.length} modules.`);

const manifest = `${JSON.stringify(kept, null, 2)}\n`;

if (!process.argv.includes("--check")) {
  await writeFile(MANIFEST, manifest);
} else if ((await readFile(MANIFEST, "utf8")).replaceAll("\r\n", "\n") !== manifest) {
  console.error(`${MANIFEST} is out of date. Run: npm run practice:build`);
  process.exitCode = 1;
}
