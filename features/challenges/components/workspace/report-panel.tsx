"use client";

import { useState } from "react";
import { Crosshair, Lightbulb, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Prose } from "@/components/prose";
import { Button } from "@/components/ui/button";
import { formatTime } from "../../format";
import type { AttemptState, Challenge } from "../../types";

interface ReportPanelProps {
  challenge: Challenge;
  attempt: AttemptState;
  author?: string;
  timeToBeat?: number;
  /** Where the cursor is, which is what gets pinned. */
  place: { file: string; line: number };
  canPin: boolean;
  onPin: () => Promise<"right" | "near" | "wrong">;
  onHint: () => Promise<void>;
}

const VERDICTS = {
  right: "That's the line. Now fix it.",
  near: "Right file, wrong line.",
  wrong: "The bug isn't in this file.",
};

export function ReportPanel({
  challenge,
  attempt,
  author,
  timeToBeat,
  place,
  canPin,
  onPin,
  onHint,
}: ReportPanelProps) {
  const [busy, setBusy] = useState<"pin" | "hint" | null>(null);
  const [verdict, setVerdict] = useState<keyof typeof VERDICTS | null>(null);

  const attemptTo = async (what: "pin" | "hint", action: () => Promise<void>) => {
    setBusy(what);
    try {
      await action();
    } catch (error) {
      console.error(error);
      toast.error("That didn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-7 p-5">
      {timeToBeat && !attempt.solved && (
        <p className="rounded-lg bg-brand px-3 py-2 text-sm text-white">
          Someone fixed this in <strong className="tabular-nums">{formatTime(timeToBeat)}</strong>. Beat it.
        </p>
      )}

      <section>
        <h2 className="font-semibold">Bug report</h2>
        <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">
          <Prose>{challenge.report}</Prose>
        </p>
        {author && (
          <p className="mt-3 text-xs text-muted-foreground">Made by {author}, who can see how you get on with it.</p>
        )}
      </section>

      <section className="rounded-xl border p-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <Crosshair className="size-4 text-brand-ink" />
          Where is the bug?
        </h2>
        {attempt.found ? (
          <p className="mt-2 text-sm">
            You pinned the right line{attempt.pins === 1 ? " on your first guess" : ` after ${attempt.pins} guesses`}. Now fix it.
          </p>
        ) : (
          <>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Work it out before you change anything. Click the line you suspect, then pin it. A right first guess is
              worth half as many points again.
            </p>
            <Button
              variant="outline"
              className="mt-3 max-w-full"
              disabled={!canPin || busy !== null}
              onClick={() => void attemptTo("pin", async () => setVerdict(await onPin()))}
            >
              {busy === "pin" ? <Loader2 className="animate-spin" /> : <Crosshair />}
              <span className="truncate">
                {canPin ? (
                  <>
                    Pin line {place.line} of <span className="font-mono text-xs">{place.file}</span>
                  </>
                ) : (
                  "Open a source file to pin a line"
                )}
              </span>
            </Button>
            <p role="status" className="mt-2 text-sm font-medium empty:hidden">
              {busy !== "pin" && verdict ? VERDICTS[verdict] : ""}
            </p>
          </>
        )}
      </section>

      {challenge.hintCount > 0 && (
        <section>
          <h2 className="font-semibold">Hints</h2>
          {attempt.hints.length > 0 && (
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
              {attempt.hints.map((hint) => (
                <li key={hint}>
                  <Prose>{hint}</Prose>
                </li>
              ))}
            </ol>
          )}
          {attempt.hints.length < challenge.hintCount && (
            <>
              {attempt.hints.length === 0 && (
                <p className="mt-1.5 text-sm text-muted-foreground">Each hint costs a fifth of the points.</p>
              )}
              <Button
                variant="outline"
                className="mt-3"
                disabled={busy !== null}
                onClick={() => void attemptTo("hint", onHint)}
              >
                {busy === "hint" ? <Loader2 className="animate-spin" /> : <Lightbulb />}
                Show hint {attempt.hints.length + 1} of {challenge.hintCount}
              </Button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
