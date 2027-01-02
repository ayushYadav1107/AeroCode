"use server";

import { revalidatePath } from "next/cache";
import { requireUserId } from "@/features/auth/require-user";
import { isBugLine } from "@/features/challenges/libs/diff-lines";
import { excerptAround } from "@/features/challenges/libs/excerpt";
import { failingTest, readChallenge } from "@/features/challenges/libs/load";
import { practiceBugs } from "@/features/challenges/libs/practice";
import { nextReview, weekNumber } from "@/features/challenges/libs/stats";
import { attemptId } from "@/features/challenges/libs/store";
import { db } from "@/lib/db";
import { LIVES, pickRound, SECONDS } from "./libs";

/** Time for the last guess to arrive. */
const GRACE = 3;

export interface Puzzle {
  title: string;
  about: string;
  /** The name of a test that fails because of the bug. */
  test: string;
  file: string;
  code: string[];
  /** The number of the first line shown. */
  firstLine: number;
}

/** Everything about a bug once it has been guessed at. */
export interface Solution {
  slug: string;
  title: string;
  file: string;
  broken: string;
  fixed: string;
  lesson: string;
  right: boolean;
  guess: number;
}

async function readBug(slug: string) {
  const { challenge, answer } = (await readChallenge(slug))!;
  const broken = challenge.files[answer.file];
  const [, name, id] = /^practice-(.+)-(\d+)$/.exec(slug)!;
  const [first, last] = excerptAround(broken, answer.lines[0]);
  const puzzle: Puzzle = {
    title: challenge.title,
    about: challenge.summary,
    test: failingTest(name, Number(id)),
    file: answer.file,
    code: broken.split("\n").slice(first - 1, last),
    firstLine: first,
  };
  return { challenge, answer, broken, puzzle };
}

/** Starts the clock. It runs here, so nobody can stop it. */
export async function startRound(): Promise<Puzzle> {
  const userId = await requireUserId();
  const bugs = pickRound(await practiceBugs());
  const week = weekNumber(new Date());
  const round = { bugs, answered: 0, score: 0, misses: 0, startedAt: new Date() };

  const { puzzle } = await readBug(bugs[0]);
  await db.speedRound.upsert({
    where: { id: `${week}:${userId}` },
    create: { id: `${week}:${userId}`, userId, week, ...round },
    update: round,
  });
  return puzzle;
}

export interface GuessResult {
  solution: Solution;
  score: number;
  misses: number;
  isBest: boolean;
  /** Missing once the round is over. */
  next?: Puzzle;
}

/** One guess per bug. Null when the time was already up. */
export async function guessLine(line: number): Promise<GuessResult | null> {
  const userId = await requireUserId();
  const round = await db.speedRound.findFirst({ where: { userId }, orderBy: { startedAt: "desc" } });
  if (!round) throw new Error("There is no round to play");
  const { id, bugs, answered, startedAt } = round;
  const isOver = round.misses >= LIVES || answered >= bugs.length;
  if (isOver || Date.now() - startedAt.getTime() > (SECONDS + GRACE) * 1000) return null;

  const slug = bugs[answered];
  const { challenge, answer, broken } = await readBug(slug);
  const right = isBugLine(answer.lines, line);
  const score = round.score + (right ? 1 : 0);
  const misses = round.misses + (right ? 0 : 1);
  const isBest = score > round.best;

  // Two guesses at the same moment: only the first finds the round as it was.
  const { count } = await db.speedRound.updateMany({
    where: { id, answered, startedAt },
    data: { answered: answered + 1, score, misses, ...(isBest && { best: score, bestAt: new Date() }) },
  });
  if (count === 0) throw new Error("That bug has already been answered");

  if (!right) {
    // Missed bugs turn up again later, when there is time to work them out.
    const { title, skill, difficulty } = challenge;
    const review = nextReview({ reviewAt: null, reviewStep: 0 }, false);
    await db.attempt.upsert({
      where: { id: attemptId(userId, slug) },
      create: { id: attemptId(userId, slug), userId, slug, title, skill, difficulty, ...review },
      update: review,
    });
  }

  const goesOn = misses < LIVES && answered + 1 < bugs.length;
  if (!goesOn) revalidatePath("/speed-round");
  return {
    solution: {
      slug,
      title: challenge.title,
      file: answer.file,
      broken,
      fixed: answer.fixed,
      lesson: answer.explanation,
      right,
      guess: line,
    },
    score,
    misses,
    isBest,
    next: goesOn ? (await readBug(bugs[answered + 1])).puzzle : undefined,
  };
}
