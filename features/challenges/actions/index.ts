"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUserId } from "@/features/auth/require-user";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { TOO_MANY, withinLimit } from "@/lib/rate-limit";
import { isBugLine, originalLine } from "../libs/diff-lines";
import { pickBug, practiceBugs } from "../libs/practice";
import { nextReview, pointsFor } from "../libs/stats";
import { getSolved, openAttempt, reviewOf, sharedSlug } from "../libs/store";
import { isSkill, type Skill } from "../skills";
import type { AttemptState, Challenge, Difficulty, LoggedEvent } from "../types";

const MAX_FILE = 100_000;
const MAX_EVENTS = 300;

const wholeNumber = (value: unknown, max: number) =>
  Number.isFinite(value) ? Math.min(Math.max(Math.floor(value as number), 0), max) : 0;

/** Keeps only files the challenge has, and never the test file. */
function cleanEdits(edits: unknown, { files, testFile }: Challenge): Record<string, string> {
  return Object.fromEntries(
    Object.entries(edits ?? {}).filter(
      ([file, text]) =>
        Object.hasOwn(files, file) &&
        file !== testFile &&
        typeof text === "string" &&
        text.length <= MAX_FILE &&
        text !== files[file],
    ),
  );
}

const EVENT_TYPES: LoggedEvent["type"][] = ["run", "hint", "pin", "edit", "replay", "coach", "fixed"];

function cleanEvents(events: unknown): Prisma.InputJsonArray {
  if (!Array.isArray(events)) return [];
  return events
    .filter((event) => EVENT_TYPES.includes(event?.type))
    .slice(-MAX_EVENTS)
    .map(({ at, type, note }) => ({
      at: wholeNumber(at, 1e6),
      type,
      note: String(note ?? "").slice(0, 120),
    }));
}

type Progress = Pick<AttemptState, "edits" | "seconds" | "runs" | "events">;

function cleanProgress(progress: Progress, challenge: Challenge, startedAt: Date) {
  // The clock runs in the browser, so never accept more time than has really passed.
  const passed = (Date.now() - startedAt.getTime()) / 1000 + 120;
  return {
    edits: JSON.stringify(cleanEdits(progress.edits, challenge)),
    seconds: wholeNumber(progress.seconds, passed),
    runs: wholeNumber(progress.runs, 1e5),
    events: cleanEvents(progress.events),
  };
}

export async function saveProgress(slug: string, progress: Progress): Promise<void> {
  const { attempt, challenge } = await openAttempt(slug);
  // A late save must not undo what finishing just stored.
  await db.attempt.updateMany({
    where: { id: attempt.id, done: false },
    data: cleanProgress(progress, challenge, attempt.startedAt),
  });
}

export async function showHint(slug: string): Promise<string[]> {
  const { attempt, answer } = await openAttempt(slug);
  const shown = Math.min(attempt.hints + 1, answer.hints.length);
  await db.attempt.update({ where: { id: attempt.id }, data: { hints: shown } });
  return answer.hints.slice(0, shown);
}

/** "near" means the right file but the wrong line. */
export type PinResult = { verdict: "right" | "near" | "wrong"; pins: number };

/** Checks a guess at which line has the bug. `text` is the file as the person sees it now. */
export async function pinLine(slug: string, file: string, line: number, text: string): Promise<PinResult> {
  const { attempt, answer, challenge } = await openAttempt(slug);
  if (attempt.found || attempt.done) return { verdict: "right", pins: attempt.pins };
  if (!Object.hasOwn(challenge.files, file) || typeof text !== "string" || text.length > MAX_FILE) {
    throw new Error("That file isn't part of this challenge");
  }

  // Edits move lines around, so look up where this one was in the original.
  const right = file === answer.file && isBugLine(answer.lines, originalLine(challenge.files[file], text, line));

  const { pins } = await db.attempt.update({
    where: { id: attempt.id },
    data: { pins: { increment: 1 }, found: right },
  });
  return { verdict: right ? "right" : file === answer.file ? "near" : "wrong", pins };
}

/** Called once every test passes. The tests run in the browser, so this trusts the result. */
export async function finish(slug: string, progress: Progress) {
  const { attempt, answer, challenge, author, userId } = await openAttempt(slug);
  const clean = cleanProgress(progress, challenge, attempt.startedAt);
  if (clean.edits === "{}") throw new Error("Nothing was changed, so nothing can be fixed");

  const chatted = Array.isArray(attempt.chat) && attempt.chat.length > 0;
  const result = {
    seconds: clean.seconds,
    hints: attempt.hints + (chatted ? 1 : 0),
    pins: attempt.found ? attempt.pins : null,
  };
  // Only the first time counts, and nobody gets points for their own challenge.
  const isOwn = author?.id === userId;
  const counts = !attempt.solvedAt && !isOwn;
  const wrongGuesses = attempt.pins - (attempt.found ? 1 : 0);
  const review = nextReview(attempt, isOwn || (result.hints === 0 && wrongGuesses === 0));

  await db.attempt.update({
    where: { id: attempt.id },
    data: {
      ...clean,
      ...review,
      done: true,
      ...(counts && {
        solvedAt: new Date(),
        solvedSeconds: result.seconds,
        solvedHints: result.hints,
        solvedPins: result.pins,
      }),
    },
  });
  revalidatePath("/challenges");
  revalidatePath("/dashboard");

  return {
    review: reviewOf(answer),
    result,
    points: counts ? pointsFor({ ...result, difficulty: challenge.difficulty }) : 0,
    /** In how many days it comes back, if at all. */
    backIn: review.reviewAt && Math.round((review.reviewAt.getTime() - Date.now()) / 86_400_000),
  };
}

/** A fresh try at something already fixed. The first result stays on record. */
export async function tryAgain(slug: string): Promise<void> {
  const { attempt } = await openAttempt(slug);
  if (!attempt.done) return;
  await db.attempt.update({
    where: { id: attempt.id },
    data: {
      edits: "{}",
      seconds: 0,
      runs: 0,
      hints: 0,
      pins: 0,
      found: false,
      done: false,
      events: [],
      chat: [],
      startedAt: new Date(),
    },
  });
}

/** Opens a bug from the review list as if it were new. */
export async function startReview(slug: string): Promise<never> {
  await tryAgain(slug);
  redirect(`/challenges/${slug}`);
}

/** Opens a practice bug the person hasn't fixed yet. */
export async function startPractice(skill?: Skill): Promise<never> {
  const userId = await requireUserId();
  const [bugs, solved] = await Promise.all([practiceBugs(), getSolved(userId)]);
  const wanted = skill && bugs.some((bug) => bug.skill === skill) ? skill : undefined;
  redirect(`/challenges/${pickBug(bugs, new Set(solved.map(({ slug }) => slug)), wanted).slug}`);
}

export interface NewChallenge {
  title: string;
  report: string;
  explanation: string;
  skill: Skill;
  difficulty: Difficulty;
  fileName: string;
  broken: string;
  fixed: string;
  tests: string;
}

/** Saves a challenge made from someone's own code. Returns its address or what is wrong. */
export async function shareChallenge(input: NewChallenge): Promise<{ slug: string } | { error: string }> {
  const userId = await requireUserId();

  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const title = text(input.title);
  const report = text(input.report);
  const explanation = text(input.explanation);
  const code = [input.broken, input.fixed, input.tests];

  if (title.length < 3 || title.length > 80) return { error: "The title needs 3 to 80 characters." };
  if (report.length < 10 || report.length > 2_000) return { error: "The bug report needs 10 to 2,000 characters." };
  if (explanation.length > 2_000) return { error: "Keep the explanation under 2,000 characters." };
  if (!isSkill(input.skill)) return { error: "Pick a bug type." };
  if (!["Easy", "Medium", "Hard"].includes(input.difficulty)) return { error: "Pick a difficulty." };
  if (!/^[\w-]{1,60}\.js$/.test(input.fileName)) {
    return { error: "The file name can use letters, numbers, - and _, and must end in .js." };
  }
  if (!code.every((part) => text(part))) return { error: "The code and the tests can't be empty." };
  if (code.some((part) => part.length > MAX_FILE)) return { error: "Each file has to be under 100 KB." };
  if (input.broken === input.fixed) return { error: "The broken and working versions are the same." };
  if (!(await withinLimit("share", userId))) return { error: TOO_MANY };

  const { id } = await db.sharedChallenge.create({
    data: {
      userId,
      title,
      report,
      explanation,
      skill: input.skill,
      difficulty: input.difficulty,
      fileName: input.fileName,
      testName: input.fileName.replace(/\.js$/, ".test.js"),
      broken: input.broken,
      fixed: input.fixed,
      tests: input.tests,
    },
    select: { id: true },
  });
  revalidatePath("/create");
  return { slug: sharedSlug(id) };
}

export async function deleteShared(id: string): Promise<void> {
  const userId = await requireUserId();
  await db.sharedChallenge.delete({ where: { id, userId } });
  revalidatePath("/create");
}
