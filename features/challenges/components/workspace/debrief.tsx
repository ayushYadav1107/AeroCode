"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, Copy, Crosshair, FilePen, FlaskConical, Lightbulb, Loader2, RotateCcw, CircleCheck, StepForward } from "lucide-react";
import { toast } from "sonner";
import { Prose } from "@/components/prose";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTime, plural } from "../../format";
import type { AttemptState, Challenge, LoggedEvent } from "../../types";
import { Diff } from "../diff";

interface DebriefProps {
  challenge: Challenge;
  attempt: AttemptState;
  /** Missing after a reload, when the points have already been counted. */
  outcome: { points: number; backIn: number | null } | null;
  onTryAgain: () => Promise<void>;
  next: { label: string; go: () => Promise<void> | void };
}

const ICONS = {
  run: FlaskConical,
  hint: Lightbulb,
  pin: Crosshair,
  edit: FilePen,
  replay: StepForward,
  coach: Bot,
  fixed: CircleCheck,
};

const describe = ({ type, note }: LoggedEvent) =>
  ({
    run: `Ran the tests: ${note}`,
    hint: `Opened ${note.toLowerCase()}`,
    pin: `Pinned ${note}`,
    edit: `Edited ${note}`,
    replay: `Stepped through "${note}"`,
    coach: "Asked the coach",
    fixed: "Every test passing",
  })[type];

export function Debrief({ challenge, attempt, outcome, onTryAgain, next }: DebriefProps) {
  const [busy, setBusy] = useState<"again" | "next" | null>(null);
  const review = attempt.review!;
  const broken = challenge.files[review.file];
  const mine = attempt.edits[review.file];
  const { seconds, pins } = attempt;
  const hints = attempt.hints.length + (attempt.chat.length > 0 ? 1 : 0);

  const copyResult = async () => {
    const url = `${window.location.origin}/challenges/${challenge.slug}?beat=${Math.max(1, seconds)}`;
    const text = `I fixed "${challenge.title}" on AeroCode in ${formatTime(seconds)} with ${plural(hints, "hint")}. Can you beat it?\n${url}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Result copied");
    } catch {
      toast.error("Could not copy the result");
    }
  };

  const go = async (what: "again" | "next", action: () => Promise<void> | void) => {
    setBusy(what);
    try {
      await action();
    } catch (error) {
      console.error(error);
      toast.error("That didn't work. Check your connection and try again.");
      setBusy(null);
    }
  };

  return (
    <div className="space-y-7 p-5">
      <section className="rounded-xl bg-pass p-5 text-white dark:text-black">
        <h2 className="text-2xl font-bold tracking-tight">Fixed in {formatTime(seconds)}</h2>
        <p className="mt-1 text-sm">
          {attempt.found
            ? pins === 1
              ? "You pinned the line on your first guess"
              : `You pinned the line after ${pins} guesses`
            : "You fixed it without pinning the line"}
          , with {plural(hints, "hint")}.
          {outcome && outcome.points > 0 && <strong> +{outcome.points} points.</strong>}
        </p>
        {outcome?.backIn && (
          <p className="mt-2 text-sm">This one comes back in {outcome.backIn} days, to see if it stuck.</p>
        )}
      </section>

      <section>
        <h2 className="font-semibold">What went wrong</h2>
        {review.explanation && <p className="mt-2 text-sm leading-relaxed"><Prose>{review.explanation}</Prose></p>}
        <p className="mt-2 text-sm">
          <Link href={`/guide/${challenge.skill}`} className="underline underline-offset-4">
            How to find bugs like this
          </Link>
        </p>
        <div className="mt-3">
          <Diff before={broken} after={review.fixed} label={`${review.file}, the original fix`} />
        </div>
        {mine !== undefined && mine !== review.fixed && (
          <div className="mt-3">
            <Diff before={broken} after={mine} label={`${review.file}, your fix`} />
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <Button variant="brand" disabled={busy !== null} onClick={() => void go("next", next.go)}>
          {next.label}
          {busy === "next" ? <Loader2 className="animate-spin" /> : <ArrowRight />}
        </Button>
        <Button variant="outline" onClick={() => void copyResult()}>
          <Copy />
          Copy result
        </Button>
        <Button variant="outline" disabled={busy !== null} onClick={() => void go("again", onTryAgain)}>
          <RotateCcw />
          Try again
        </Button>
      </div>

      <section>
        <h2 className="font-semibold">How you got there</h2>
        <ol className="mt-3 space-y-0">
          {attempt.events.map((event, i) => {
            const Icon = ICONS[event.type];
            return (
              <li key={i} className="relative flex gap-3 pb-4 text-sm last:pb-0">
                {i < attempt.events.length - 1 && <span className="absolute top-6 bottom-0 left-3 w-px bg-border" />}
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full bg-muted",
                    event.type === "fixed" && "bg-pass text-white dark:text-black",
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 pt-0.5 break-words">{describe(event)}</span>
                <span className="pt-0.5 text-xs text-muted-foreground tabular-nums">{formatTime(event.at)}</span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
