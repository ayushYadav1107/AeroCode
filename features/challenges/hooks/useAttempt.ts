"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as actions from "../actions";
import type { AttemptState, LoggedEvent } from "../types";

const SAVE_DELAY = 1_200;
const RETRY_DELAY = 8_000;

type Outcome = Pick<Awaited<ReturnType<typeof actions.finish>>, "points" | "backIn">;

/** One person's work on one challenge, saved to their account as they go. */
export function useAttempt(slug: string, saved: AttemptState, isReady: boolean) {
  const [attempt, setAttempt] = useState(saved);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "failed">("saved");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  // The newest values, for callbacks that outlive the render they were made in.
  const latest = useRef(saved);
  const clock = useRef(saved.seconds);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hasChanges = useRef(false);

  const change = useCallback((update: Partial<AttemptState>) => {
    latest.current = { ...latest.current, ...update };
    setAttempt(latest.current);
  }, []);

  const progress = useCallback(() => {
    const { edits, runs, events } = latest.current;
    return { edits, runs, events, seconds: clock.current };
  }, []);

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    if (!hasChanges.current || latest.current.review) return;
    hasChanges.current = false;
    setSaveState("saving");
    try {
      await actions.saveProgress(slug, progress());
      if (!hasChanges.current) setSaveState("saved");
    } catch (error) {
      console.error("Could not save:", error);
      hasChanges.current = true;
      setSaveState("failed");
    }
  }, [slug, progress]);

  useEffect(() => {
    if (saveState !== "failed") return;
    const retry = setTimeout(() => void save(), RETRY_DELAY);
    return () => clearTimeout(retry);
  }, [saveState, save]);

  const saveSoon = useCallback(() => {
    hasChanges.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), SAVE_DELAY);
  }, [save]);

  const log = useCallback(
    (type: LoggedEvent["type"], note: string) => {
      const event = { at: clock.current, type, note };
      change({ events: [...latest.current.events, event] });
      saveSoon();
    },
    [change, saveSoon],
  );

  const edit = useCallback(
    (file: string, text: string) => {
      change({ edits: { ...latest.current.edits, [file]: text } });
      // One entry per stretch of typing in a file is enough to tell the story.
      const last = latest.current.events.at(-1);
      if (last?.type === "edit" && last.note === file) saveSoon();
      else log("edit", file);
    },
    [change, log, saveSoon],
  );

  const showHint = useCallback(async () => {
    const hints = await actions.showHint(slug);
    change({ hints });
    log("hint", `Hint ${hints.length}`);
  }, [slug, change, log]);

  const pinLine = useCallback(
    async (file: string, line: number, text: string) => {
      const { verdict, pins } = await actions.pinLine(slug, file, line, text);
      change({ pins, found: verdict === "right" });
      const notes = { right: "right", near: "right file, wrong line", wrong: "wrong file" };
      log("pin", `${file}:${line}, ${notes[verdict]}`);
      return verdict;
    },
    [slug, change, log],
  );

  const finish = useCallback(async () => {
    clearTimeout(timer.current);
    const event = { at: clock.current, type: "fixed" as const, note: "" };
    const events = [...latest.current.events, event];
    const { review, result, points, backIn } = await actions.finish(slug, { ...progress(), events });
    hasChanges.current = false;
    change({ events, review, seconds: result.seconds, solved: latest.current.solved ?? result });
    setOutcome({ points, backIn });
    setSaveState("saved");
  }, [slug, change, progress]);

  const resetFiles = useCallback(() => {
    change({ edits: {} });
    saveSoon();
  }, [change, saveSoon]);

  const tryAgain = useCallback(async () => {
    await actions.tryAgain(slug);
    clock.current = 0;
    setOutcome(null);
    change({ edits: {}, seconds: 0, runs: 0, hints: [], pins: 0, found: false, events: [], chat: [], review: null });
  }, [slug, change]);

  // The clock stops while the tab is hidden and once the bug is fixed.
  const isFixed = attempt.review !== null;
  useEffect(() => {
    if (!isReady || isFixed) return;
    const interval = setInterval(() => {
      if (document.hidden) return;
      clock.current += 1;
      // Keeps the saved time roughly right while someone is only reading.
      if (clock.current % 30 === 0) saveSoon();
    }, 1000);
    return () => clearInterval(interval);
  }, [isReady, isFixed, saveSoon]);

  // Don't lose the last second of typing when the tab is closed or the page left.
  useEffect(() => {
    const saveNow = () => {
      if (document.hidden) void save();
    };
    document.addEventListener("visibilitychange", saveNow);
    return () => {
      document.removeEventListener("visibilitychange", saveNow);
      void save();
    };
  }, [save]);

  return {
    attempt,
    latestRef: latest,
    clockRef: clock,
    saveState,
    outcome,
    change,
    log,
    edit,
    showHint,
    pinLine,
    finish,
    resetFiles,
    tryAgain,
  };
}
