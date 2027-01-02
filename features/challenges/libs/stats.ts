import { SKILL_IDS, type Skill } from "../skills";
import type { Difficulty } from "../types";

/** A challenge someone has fixed, as it went the first time. */
export interface Solved {
  slug: string;
  title: string;
  skill: Skill;
  difficulty: Difficulty;
  solvedAt: Date;
  seconds: number;
  hints: number;
  /** Guesses needed to pin the line, or null if it never was. */
  pins: number | null;
}

export interface SkillStats {
  skill: Skill;
  solved: number;
  points: number;
  /** How many were pinned at all, and how many on the first guess. */
  pinned: number;
  firstGuess: number;
}

const POINTS: Record<Difficulty, number> = { Easy: 10, Medium: 20, Hard: 40 };

/** Each hint costs a fifth. Pinning the line on the first guess adds half. */
export function pointsFor({ difficulty, hints, pins }: Pick<Solved, "difficulty" | "hints" | "pins">): number {
  const base = POINTS[difficulty];
  return Math.round(base - Math.min(hints, 3) * (base / 5) + (pins === 1 ? base / 2 : 0));
}

/** Level 2 starts at 50 points and each level takes 50 more than the last. */
export function levelFor(points: number): { level: number; from: number; to: number } {
  const startOf = (level: number) => 25 * level * (level - 1);
  let level = 1;
  while (points >= startOf(level + 1)) level += 1;
  return { level, from: startOf(level), to: startOf(level + 1) };
}

const DAY = 86_400_000;
/** Days are in UTC everywhere, so the daily bug changes for everyone at once. */
export const dayNumber = (date: Date) => Math.floor(date.getTime() / DAY);
export const dayText = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

/** Weeks start on Monday. January 1, 1970 was a Thursday. */
export const weekNumber = (date: Date) => Math.floor((dayNumber(date) + 3) / 7);

/** How long until a bug comes back, each time it goes well. After the last one it stays away. */
const REVIEW_DAYS = [2, 7, 21];

/** When to show a bug again. One that was found cleanly the first time never comes back. */
export function nextReview(
  { reviewAt, reviewStep }: { reviewAt: Date | null; reviewStep: number },
  wentWell: boolean,
  now = new Date(),
): { reviewAt: Date | null; reviewStep: number } {
  const step = wentWell ? (reviewAt ? reviewStep + 1 : REVIEW_DAYS.length) : 0;
  return step < REVIEW_DAYS.length
    ? { reviewAt: new Date(now.getTime() + REVIEW_DAYS[step] * DAY), reviewStep: step }
    : { reviewAt: null, reviewStep: 0 };
}

/** Days in a row with a fix. Today only counts once there is one, but doesn't break the streak. */
function streakOf(days: Set<number>, today: number): number {
  let day = days.has(today) ? today : today - 1;
  let length = 0;
  while (days.has(day)) {
    length += 1;
    day -= 1;
  }
  return length;
}

function longestStreak(days: Set<number>): number {
  return Math.max(0, ...[...days].map((day) => streakOf(days, day)));
}

const ACTIVITY_DAYS = 7 * 18;

export function summarize(solved: Solved[], now = new Date()) {
  const today = dayNumber(now);
  const perDay = new Map<number, number>();
  for (const { solvedAt } of solved) {
    const day = dayNumber(solvedAt);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  const days = new Set(perDay.keys());

  const skills = SKILL_IDS.map((skill): SkillStats => {
    const mine = solved.filter((item) => item.skill === skill);
    return {
      skill,
      solved: mine.length,
      points: mine.reduce((sum, item) => sum + pointsFor(item), 0),
      pinned: mine.filter((item) => item.pins !== null).length,
      firstGuess: mine.filter((item) => item.pins === 1).length,
    };
  });

  const points = skills.reduce((sum, skill) => sum + skill.points, 0);
  const pinned = skills.reduce((sum, skill) => sum + skill.pinned, 0);

  // Whole weeks, ending with this one.
  const weekday = (today + 3) % 7;
  const firstDay = today - weekday - (ACTIVITY_DAYS - 7);

  return {
    solved: solved.length,
    points,
    ...levelFor(points),
    streak: streakOf(days, today),
    longestStreak: longestStreak(days),
    solvedToday: days.has(today),
    noHints: solved.filter((item) => item.hints === 0).length,
    /** Share of pinned lines that were right on the first guess, or null before the first pin. */
    accuracy: pinned ? skills.reduce((sum, skill) => sum + skill.firstGuess, 0) / pinned : null,
    skills,
    activity: Array.from({ length: today - firstDay + 1 }, (_, i) => ({
      day: dayText(firstDay + i),
      count: perDay.get(firstDay + i) ?? 0,
    })),
  };
}

export type Stats = ReturnType<typeof summarize>;

/** The skill worth practising next: untouched ones first, then the one missed most often. */
export function weakestSkill({ skills }: Stats): Skill {
  const score = ({ solved, firstGuess }: SkillStats) => (solved === 0 ? -1 : firstGuess / solved + solved / 100);
  return [...skills].sort((a, b) => score(a) - score(b))[0].skill;
}
