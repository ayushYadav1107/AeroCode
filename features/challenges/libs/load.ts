import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import practiceBugs from "../../../practice/bugs.json" with { type: "json" };
import type { Skill } from "../skills";
import type { ChallengeWithAnswer } from "../types";
import { findBugs, plantBug, RULES } from "./plant-bug";

// In the order shown to visitors. Also the only folder names a URL can load.
export const CHALLENGE_SLUGS = [
  "hundred-dollar-bargain",
  "locked-document",
  "next-meeting",
  "finished-backup",
  "wrong-invoice",
  "missing-cent",
  "forgotten-favourites",
  "forgetful-cache",
  "quiet-hours",
  "midnight-orders",
  "stubborn-undo",
  "wrong-results",
  "broken-emoji",
  "double-messages",
  "skipped-february",
  "folder-next-door",
  "shared-settings",
  "last-row",
  "friday-sales",
  "missing-stock",
  "switched-off",
  "stuck-uploads",
  "two-coffees",
  "everyone-admin",
];

/** The bugs in each practice module that its tests catch. Written by `npm run practice:build`. */
export const PRACTICE: Record<string, number[]> = Object.fromEntries(
  Object.entries(practiceBugs).map(([name, bugs]) => [name, Object.keys(bugs).map(Number)]),
);

/** The name of a test that one of those bugs breaks. */
export const failingTest = (name: string, id: number) =>
  (practiceBugs as Record<string, Record<string, string>>)[name][id];

async function readProject(folder: "challenges" | "practice", name: string, infoFile: string) {
  const root = path.join(process.cwd(), folder, name);
  // Git on Windows may check these files out with CRLF line endings.
  const read = async (file: string) =>
    (await readFile(path.join(root, file), "utf8")).replaceAll("\r\n", "\n");

  const files: Record<string, string> = {};
  for (const folder of ["src", "test"]) {
    for (const file of (await readdir(path.join(root, folder))).sort()) {
      files[`${folder}/${file}`] = await read(`${folder}/${file}`);
    }
  }

  const testFile = Object.keys(files).find((file) => file.startsWith("test/"))!;
  return { info: JSON.parse(await read(infoFile)), files, testFile };
}

/** Line numbers, counting from 1, of a piece of text inside a file. */
function linesOf(source: string, start: number, length: number): [number, number] {
  const lineAt = (position: number) => source.slice(0, position).split("\n").length;
  return [lineAt(start), lineAt(start + length)];
}

/** Hand-written. The bug is in the files and `fix` takes it out. */
async function readCurated(slug: string): Promise<ChallengeWithAnswer> {
  const { info, files, testFile } = await readProject("challenges", slug, "challenge.json");
  const { fix, hints, explanation, ...details } = info;
  const source = files[fix.file];

  return {
    challenge: { ...details, slug, files, testFile, hintCount: hints.length },
    answer: {
      hints,
      explanation,
      file: fix.file,
      fixed: source.replace(fix.find, () => fix.replace),
      lines: linesOf(source, source.indexOf(fix.find), fix.find.length),
    },
  };
}

let titles: Promise<{ slug: string; title: string; skill: Skill }[]> | undefined;

/** Just enough of the hand-written challenges to list them in a menu. Read once. */
export function challengeTitles() {
  return (titles ??= Promise.all(
    CHALLENGE_SLUGS.map(async (slug) => {
      const { title, skill } = (await readCurated(slug)).challenge;
      return { slug, title, skill };
    }),
  ));
}

// Read once, because the files only change with a deployment.
const modules = new Map<string, ReturnType<typeof loadModule>>();
export function readModule(name: string) {
  if (!modules.has(name)) modules.set(name, loadModule(name));
  return modules.get(name)!;
}

async function loadModule(name: string) {
  const { info, files, testFile } = await readProject("practice", name, "module.json");
  const file = Object.keys(files).find((file) => file !== testFile)!;
  return { info: info as { title: string; about: string; skill?: Skill }, files, testFile, file };
}

// A missing line is harder to see than a wrong one.
const MISSING_CODE = ["lostGuard", "lostAwait", "lostCopy", "lostStep"];

/** Generated. The files are correct and the bug is planted here. */
async function readPractice(name: string, id: number): Promise<ChallengeWithAnswer> {
  const { info, files, testFile, file } = await readModule(name);
  const bug = findBugs(files[file])[id];
  const { skill, hint, lesson } = RULES[bug.rule];
  const broken = plantBug(files[file], bug);
  const hard = MISSING_CODE.includes(bug.rule);
  const lines = linesOf(broken, bug.start, bug.replacement.length);

  const hints = [
    bug.inside ? `The change is inside \`${bug.inside}()\`.` : "The change is outside any function.",
    hint,
    `Look at line ${bug.line} of \`${file}\`.`,
  ];

  return {
    challenge: {
      slug: `practice-${name}-${id}`,
      title: info.title,
      // In code that guards something, every mistake is a security bug.
      skill: info.skill ?? skill,
      difficulty: hard ? "Medium" : "Easy",
      minutes: hard ? 8 : 5,
      summary: info.about,
      report: `${info.about}\n\nIt worked until someone edited ${file}. One small change broke it. Find the change and undo its effect.`,
      hintCount: hints.length,
      files: { ...files, [file]: broken },
      testFile,
    },
    answer: { hints, explanation: lesson, file, fixed: files[file], lines },
  };
}

/** Curated and practice challenges. Returns null for anything that isn't on the lists. */
export async function readChallenge(slug: string): Promise<ChallengeWithAnswer | null> {
  if (CHALLENGE_SLUGS.includes(slug)) return readCurated(slug);

  const [, name, id] = /^practice-([a-z-]+)-(\d+)$/.exec(slug) ?? [];
  return name && Object.hasOwn(PRACTICE, name) && PRACTICE[name].includes(Number(id))
    ? readPractice(name, Number(id))
    : null;
}
