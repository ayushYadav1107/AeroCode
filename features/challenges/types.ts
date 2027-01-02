import type { Skill } from "./skills";

export type Difficulty = "Easy" | "Medium" | "Hard";

/** Everything the browser gets. Hints and answers stay on the server until they are earned. */
export interface Challenge {
  slug: string;
  title: string;
  skill: Skill;
  difficulty: Difficulty;
  minutes: number;
  summary: string;
  report: string;
  hintCount: number;
  /** File contents by path from the project root, e.g. "src/money.js". */
  files: Record<string, string>;
  testFile: string;
}

export interface Answer {
  hints: string[];
  explanation: string;
  /** The file with the bug, and what it looks like once fixed. */
  file: string;
  fixed: string;
  /** First and last line of the bug, counting from 1 in the broken file. */
  lines: [first: number, last: number];
}

export interface ChallengeWithAnswer {
  challenge: Challenge;
  answer: Answer;
}

export interface TestResult {
  name: string;
  ok: boolean;
  error?: string;
}

/** One thing that happened while someone was working, for the timeline in the debrief. */
export interface LoggedEvent {
  /** Seconds on the clock. */
  at: number;
  type: "run" | "hint" | "pin" | "edit" | "replay" | "coach" | "fixed";
  note: string;
}

export interface CoachMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AttemptState {
  edits: Record<string, string>;
  seconds: number;
  runs: number;
  /** The hints shown so far. */
  hints: string[];
  pins: number;
  found: boolean;
  events: LoggedEvent[];
  chat: CoachMessage[];
  /** How it went the first time it was fixed. */
  solved: { seconds: number; hints: number; pins: number | null } | null;
  /** Only there once the current try is fixed. */
  review: Omit<Answer, "hints"> | null;
}
