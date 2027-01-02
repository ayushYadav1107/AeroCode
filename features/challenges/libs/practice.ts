import type { Skill } from "../skills";
import type { Challenge } from "../types";
import { excerptAround } from "./excerpt";
import { PRACTICE, readChallenge } from "./load";
import { dayNumber } from "./stats";

export interface PracticeBug extends Pick<Challenge, "slug" | "title" | "skill" | "difficulty"> {
  /** First and last line to show when there is no room for the whole file. */
  shown: [first: number, last: number];
}

let bugs: Promise<PracticeBug[]> | undefined;

/** Every practice bug. Read once, because the files only change with a deployment. */
export function practiceBugs(): Promise<PracticeBug[]> {
  return (bugs ??= Promise.all(
    Object.entries(PRACTICE).flatMap(([name, ids]) =>
      ids.map(async (id) => {
        const { challenge, answer } = (await readChallenge(`practice-${name}-${id}`))!;
        const { slug, title, skill, difficulty, files } = challenge;
        return { slug, title, skill, difficulty, shown: excerptAround(files[answer.file], answer.lines[0]) };
      }),
    ),
  ));
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/**
 * The same bug for everyone on a given day. Jumping by a fixed step that shares no
 * factor with the total visits every bug once before any comes back.
 */
export function dailySlug(date = new Date(), practice = PRACTICE): string {
  const slugs = Object.entries(practice).flatMap(([name, ids]) => ids.map((id) => `practice-${name}-${id}`));
  let step = Math.round(slugs.length * 0.618);
  while (gcd(step, slugs.length) !== 1) step += 1;
  return slugs[(dayNumber(date) * step) % slugs.length];
}

/** A random bug the person hasn't fixed yet, or any bug once they have fixed them all. */
export function pickBug(all: PracticeBug[], solved: Set<string>, skill?: Skill): PracticeBug {
  const wanted = skill ? all.filter((bug) => bug.skill === skill) : all;
  const fresh = wanted.filter((bug) => !solved.has(bug.slug));
  const pool = fresh.length > 0 ? fresh : wanted;
  return pool[Math.floor(Math.random() * pool.length)];
}
