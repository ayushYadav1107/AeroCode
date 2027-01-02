// Database reads for pages and actions. Import it from server code only.
import { requireUserId } from "@/features/auth/require-user";
import { db } from "@/lib/db";
import type { Attempt as AttemptRow, SharedChallenge } from "@/lib/generated/prisma/client";
import type { Skill } from "../skills";
import type { Answer, AttemptState, ChallengeWithAnswer, CoachMessage, Difficulty, LoggedEvent } from "../types";
import { changedLines } from "./diff-lines";
import { readChallenge } from "./load";
import type { Solved } from "./stats";

const SHARED = "shared-";
export const sharedSlug = (id: string) => SHARED + id;

export const attemptId = (userId: string, slug: string) => `${userId}:${slug}`;

function fromShared(row: SharedChallenge): ChallengeWithAnswer {
  const file = `src/${row.fileName}`;
  const testFile = `test/${row.testName}`;

  return {
    challenge: {
      slug: sharedSlug(row.id),
      title: row.title,
      skill: row.skill as Skill,
      difficulty: row.difficulty as Difficulty,
      minutes: { Easy: 5, Medium: 10, Hard: 15 }[row.difficulty] ?? 10,
      summary: row.report,
      report: row.report,
      hintCount: 0,
      files: { [file]: row.broken, [testFile]: row.tests },
      testFile,
    },
    answer: {
      hints: [],
      explanation: row.explanation,
      file,
      fixed: row.fixed,
      lines: changedLines(row.broken, row.fixed),
    },
  };
}

export interface FoundChallenge extends ChallengeWithAnswer {
  /** Set when someone made it from their own code. */
  author?: { id: string; name: string | null };
}

/** Any challenge by its address: hand-written, generated or shared by someone. */
export async function findChallenge(slug: string): Promise<FoundChallenge | null> {
  if (!slug.startsWith(SHARED)) return readChallenge(slug);

  const row = await db.sharedChallenge.findUnique({
    where: { id: slug.slice(SHARED.length) },
    include: { user: { select: { id: true, name: true } } },
  });
  return row && { ...fromShared(row), author: row.user };
}

/** What the browser may know about an attempt. The answer is only added once it is fixed. */
export function toState(row: AttemptRow | null, answer: Answer): AttemptState {
  return {
    edits: JSON.parse(row?.edits ?? "{}"),
    seconds: row?.seconds ?? 0,
    runs: row?.runs ?? 0,
    hints: answer.hints.slice(0, row?.hints ?? 0),
    pins: row?.pins ?? 0,
    found: row?.found ?? false,
    events: (row?.events ?? []) as unknown as LoggedEvent[],
    chat: (row?.chat ?? []) as unknown as CoachMessage[],
    solved: row?.solvedAt
      ? { seconds: row.solvedSeconds ?? 0, hints: row.solvedHints ?? 0, pins: row.solvedPins }
      : null,
    review: row?.done ? reviewOf(answer) : null,
  };
}

export function reviewOf({ explanation, file, fixed, lines }: Answer) {
  return { explanation, file, fixed, lines };
}

/** The signed-in person's attempt at a challenge, created the first time it is needed. */
export async function openAttempt(slug: string) {
  const userId = await requireUserId();
  const found = await findChallenge(slug);
  if (!found) throw new Error("This challenge doesn't exist any more");

  const id = attemptId(userId, slug);
  const { title, skill, difficulty } = found.challenge;
  const attempt =
    (await db.attempt.findUnique({ where: { id } })) ??
    (await db.attempt
      .create({ data: { id, userId, slug, title, skill, difficulty } })
      // Another request created it a moment ago.
      .catch(() => db.attempt.findUniqueOrThrow({ where: { id } })));

  return { ...found, attempt, userId };
}

export async function getAttempt(userId: string, slug: string) {
  return db.attempt.findUnique({ where: { id: attemptId(userId, slug) } });
}

export async function getSolved(userId: string): Promise<Solved[]> {
  const rows = await db.attempt.findMany({
    where: { userId, solvedAt: { not: null } },
    orderBy: { solvedAt: "desc" },
    select: {
      slug: true,
      title: true,
      skill: true,
      difficulty: true,
      solvedAt: true,
      solvedSeconds: true,
      solvedHints: true,
      solvedPins: true,
    },
  });

  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    skill: row.skill as Skill,
    difficulty: row.difficulty as Difficulty,
    solvedAt: row.solvedAt!,
    seconds: row.solvedSeconds ?? 0,
    hints: row.solvedHints ?? 0,
    pins: row.solvedPins,
  }));
}

/** Started but not fixed yet, newest first. */
export async function getUnfinished(userId: string) {
  const rows = await db.attempt.findMany({
    where: { userId, solvedAt: null },
    orderBy: { updatedAt: "desc" },
    select: { slug: true, title: true, skill: true, difficulty: true, seconds: true, updatedAt: true, reviewAt: true },
  });
  // Bugs missed in a speed round have a row too, but they belong to the review list.
  return rows.filter(({ reviewAt }) => reviewAt === null);
}

/** Bugs that went badly before and are worth another look by now. */
export async function getDue(userId: string) {
  return db.attempt.findMany({
    where: { userId, reviewAt: { lte: new Date() } },
    orderBy: { reviewAt: "asc" },
    select: { slug: true, title: true, skill: true, difficulty: true },
  });
}

/** How everyone did on these challenges. Only show it to the person who made them. */
export async function getResults(slugs: string[]) {
  return db.attempt.findMany({
    where: { slug: { in: slugs } },
    orderBy: { startedAt: "desc" },
    select: {
      id: true,
      slug: true,
      userId: true,
      seconds: true,
      runs: true,
      events: true,
      solvedAt: true,
      solvedSeconds: true,
      solvedHints: true,
      solvedPins: true,
      user: { select: { name: true } },
    },
  });
}
