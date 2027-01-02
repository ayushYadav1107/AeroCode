"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ChevronRight, Loader2, RotateCcw, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { CodeLines } from "@/components/code-lines";
import { Monkey } from "@/components/monkey";
import { Prose } from "@/components/prose";
import { Button } from "@/components/ui/button";
import { Diff } from "@/features/challenges/components/diff";
import { formatTime } from "@/features/challenges/format";
import { cn } from "@/lib/utils";
import { guessLine, startRound, type Puzzle, type Solution } from "../actions";
import { LIVES, SECONDS } from "../libs";

interface Round {
  puzzle: Puzzle;
  /** On the clock of `performance.now()`. */
  endsAt: number;
  solved: Solution[];
  isBest: boolean;
}

export function SpeedRound({ best, children }: { best: number; children: React.ReactNode }) {
  const router = useRouter();
  const [round, setRound] = useState<Round | null>(null);
  const [isOver, setIsOver] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  /** The line being checked, and then whether it was right. */
  const [guess, setGuess] = useState<{ line: number; right?: boolean } | null>(null);

  const start = async () => {
    setIsStarting(true);
    try {
      const puzzle = await startRound();
      setRound({ puzzle, endsAt: performance.now() + SECONDS * 1000, solved: [], isBest: false });
      setIsOver(false);
      setGuess(null);
      window.scrollTo(0, 0);
    } catch (error) {
      console.error(error);
      toast.error("The round couldn't be started. Check your connection and try again.");
    } finally {
      setIsStarting(false);
    }
  };

  const pick = async (line: number) => {
    if (guess || !round) return;
    setGuess({ line });
    try {
      const result = await guessLine(line);
      if (!result) return setIsOver(true);
      const { solution, isBest, next } = result;
      const solved = [...round.solved, solution];
      setRound({ ...round, solved, isBest: round.isBest || isBest });
      setGuess({ line, right: solution.right });

      // Long enough to see whether it was right.
      await new Promise((resolve) => setTimeout(resolve, 650));
      if (!next) return setIsOver(true);
      setRound({ ...round, puzzle: next, solved, isBest: round.isBest || isBest });
      setGuess(null);
      window.scrollTo(0, 0);
    } catch (error) {
      console.error(error);
      toast.error("That guess didn't reach the server. Try again.");
      setGuess(null);
    }
  };

  if (!round) {
    return (
      <>
        <section className="relative overflow-hidden rounded-2xl bg-brand p-6 text-white sm:p-8">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Speed round</h1>
          <p className="mt-3 max-w-md text-lg leading-relaxed text-pretty">
            Three minutes, one bug after another. Tap the line that&apos;s wrong. Three misses and it&apos;s over.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button size="lg" className="h-11 bg-white px-5 text-base text-black hover:bg-white/85" disabled={isStarting} onClick={() => void start()}>
              {isStarting ? <Loader2 className="animate-spin" /> : <Zap />}
              Start the clock
            </Button>
            {best > 0 && <p className="font-semibold">Your best: {best}</p>}
          </div>
          <Monkey
            width={220}
            className="aero-peek absolute right-6 -bottom-10 hidden [filter:drop-shadow(0_0_0.5px_white)_drop-shadow(0_0_1.5px_white)] lg:block"
          />
        </section>
        {children}
      </>
    );
  }

  const score = round.solved.filter(({ right }) => right).length;
  const misses = round.solved.length - score;

  if (isOver) {
    return (
      <>
        <section className="rounded-2xl bg-foreground p-6 text-background sm:p-8">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            {score} {score === 1 ? "bug" : "bugs"} found
          </h1>
          <p className="mt-2 text-lg">
            {round.isBest
              ? "That's your best yet."
              : misses >= LIVES
                ? "Three misses, so that's it for this round."
                : "Time's up."}
          </p>
          <Button variant="brand" size="lg" className="mt-5 h-11 px-5 text-base" disabled={isStarting} onClick={() => void start()}>
            {isStarting ? <Loader2 className="animate-spin" /> : <RotateCcw />}
            Play again
          </Button>
        </section>

        {round.solved.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-bold tracking-tight">What they were</h2>
            {misses > 0 && (
              <p className="mt-1 text-sm text-muted-foreground">
                The ones you missed come back for review in two days.
              </p>
            )}
            <ol className="mt-4 divide-y rounded-xl border bg-card">
              {round.solved.map((solution) => (
                <SolutionRow key={solution.slug} solution={solution} />
              ))}
            </ol>
          </section>
        )}
        {children}
      </>
    );
  }

  const { puzzle } = round;
  return (
    <section aria-label="Speed round">
      <h1 className="sr-only">Speed round</h1>
      <div className="sticky top-14 z-10 -mx-4 border-b bg-background px-4 pt-1 pb-3 sm:-mx-8 sm:px-8">
        <div className="flex items-center gap-4">
          <p className="text-2xl font-extrabold tabular-nums" role="status">
            {score} <span className="text-sm font-medium text-muted-foreground">found</span>
          </p>
          <p className="flex gap-1" role="img" aria-label={`${misses} of ${LIVES} misses`}>
            {Array.from({ length: LIVES }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "flex size-6 items-center justify-center rounded-md",
                  i < misses ? "bg-brand text-white" : "bg-muted text-muted-foreground/50",
                )}
              >
                <X className="size-4" />
              </span>
            ))}
          </p>
          <Countdown
            endsAt={round.endsAt}
            onEnd={() => {
              setIsOver(true);
              router.refresh();
            }}
          />
        </div>
      </div>

      <div key={puzzle.test + round.solved.length} className="aero-rise mt-5 overflow-hidden rounded-2xl border bg-card">
        <div className="p-4 sm:px-5">
          <h2 className="text-lg font-bold tracking-tight">{puzzle.title}</h2>
          <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{puzzle.about}</p>
        </div>
        <p
          className={cn(
            "flex items-start gap-2 px-4 py-2.5 text-sm font-medium text-white sm:px-5",
            guess?.right ? "bg-pass dark:text-black" : "bg-brand",
          )}
        >
          {guess?.right ? <Check className="mt-0.5 size-4 shrink-0" /> : <X className="mt-0.5 size-4 shrink-0" />}
          <span className="sr-only">Failing test:</span>
          {puzzle.test}
        </p>
        <CodeLines
          code={puzzle.code}
          firstLine={puzzle.firstLine}
          label={`${puzzle.file}. Pick the line with the bug.`}
          onPick={(line) => void pick(line)}
          disabled={guess !== null}
          wrong={guess?.right === false ? [guess.line] : []}
          bug={guess?.right ? { line: guess.line } : undefined}
        />
      </div>
    </section>
  );
}

/** On its own, so each tick only redraws the clock. */
function Countdown({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const [left, setLeft] = useState(SECONDS);

  useEffect(() => {
    const interval = setInterval(() => {
      const seconds = Math.max(0, (endsAt - performance.now()) / 1000);
      setLeft(seconds);
      if (seconds === 0) {
        clearInterval(interval);
        onEnd();
      }
    }, 200);
    return () => clearInterval(interval);
  }, [endsAt, onEnd]);

  const isShort = left <= 20;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <div className="h-2.5 flex-1 overflow-hidden rounded-sm bg-muted">
        <div
          className={cn("h-full rounded-sm", isShort ? "bg-brand" : "bg-foreground")}
          style={{ width: `${(left / SECONDS) * 100}%` }}
        />
      </div>
      <span role="timer" className={cn("font-mono text-lg font-bold tabular-nums", isShort && "text-brand-ink")}>
        {formatTime(Math.ceil(left))}
      </span>
    </div>
  );
}

function SolutionRow({ solution: { slug, title, file, broken, fixed, lesson, right } }: { solution: Solution }) {
  return (
    <li>
      <details className="group" open={!right}>
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-muted/50 sm:px-5">
          <span
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-full text-white",
              right ? "bg-pass dark:text-black" : "bg-brand",
            )}
          >
            {right ? <Check className="size-4" aria-label="Found" /> : <X className="size-4" aria-label="Missed" />}
          </span>
          <span className="flex-1 font-semibold">{title}</span>
          <ChevronRight className="size-4 text-muted-foreground transition-transform group-open:rotate-90" />
        </summary>
        <div className="space-y-3 px-4 pb-4 sm:px-5">
          <p className="max-w-prose text-sm leading-relaxed">
            <Prose>{lesson}</Prose>
          </p>
          <Diff before={broken} after={fixed} label={file} />
          <Button variant="outline" size="sm" asChild>
            <Link href={`/challenges/${slug}`}>
              Open it with its tests
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </details>
    </li>
  );
}
