"use client";

import { useCallback, useMemo, useState } from "react";
import type { WebContainer } from "@webcontainer/api";
import type { Call, Replay, Step } from "../libs/replay";
import { recordTest } from "../libs/run-tests";
import type { Challenge } from "../types";

interface Recorded extends Replay {
  testName: string;
  /** The code it was recorded from, to notice when that changes. */
  edits: Record<string, string>;
}

/** The calls that lead to this one, outermost first. */
export function pathTo(calls: Call[], call: number): number[] {
  const { parent } = calls[call];
  return parent === null ? [call] : [...pathTo(calls, parent), call];
}

/** The next step that isn't inside a call made from here. */
export function stepOver({ calls, steps }: Replay, at: number): number {
  const path = new Set(pathTo(calls, steps[at].call));
  const next = steps.findIndex(({ call }, i) => i > at && path.has(call));
  return next === -1 ? steps.length - 1 : next;
}

/** The step that gave a variable the value it has now. */
export function originOf(steps: Step[], at: number, name: string): number {
  const { call, vars } = steps[at];
  let first = at;
  for (let i = at; i >= 0; i--) {
    if (steps[i].call !== call) continue;
    if (steps[i].vars[name] !== vars[name]) break;
    first = i;
  }
  // The step before the value first shows up is the one that made it: an assignment here,
  // the return of a call, or the line that passed it in.
  return Math.max(0, first - 1);
}

export function useReplay(
  instance: WebContainer | null,
  challenge: Challenge,
  edits: Record<string, string>,
  onTimeout: () => void,
) {
  const [replay, setReplay] = useState<Recorded | null>(null);
  const [at, setAt] = useState(0);
  const [recording, setRecording] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const record = useCallback(
    async (testName: string) => {
      if (!instance || recording) return null;
      setRecording(testName);
      setError(null);
      setReplay(null);
      try {
        const recorded = await recordTest(instance, challenge, edits, testName);
        if (!recorded) onTimeout();
        if (!recorded?.steps.length) throw new Error("Nothing was recorded");
        setReplay({ ...recorded, testName, edits });
        setAt(0);
        return recorded;
      } catch (error) {
        console.error("Could not record the test:", error);
        setError(
          error instanceof SyntaxError
            ? `The code has a syntax error, so it can't run: ${error.message}`
            : "This test couldn't be recorded. The code may stop before it starts, so check the Output tab.",
        );
        return null;
      } finally {
        setRecording(null);
      }
    },
    [instance, challenge, edits, recording, onTimeout],
  );

  const step = replay?.steps[at];
  const isStale = replay !== null && replay.edits !== edits;

  /** Lines of each file that ran at least once. */
  const ran = useMemo(() => {
    const lines: Record<string, Set<number>> = {};
    for (const { call, line } of replay?.steps ?? []) (lines[replay!.calls[call].file] ??= new Set()).add(line);
    return lines;
  }, [replay]);

  return { replay, at, setAt, step, file: step && replay!.calls[step.call].file, isStale, ran, record, recording, error };
}
