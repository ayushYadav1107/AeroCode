"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { CodeLines } from "@/components/code-lines";
import { Prose } from "@/components/prose";
import { cn } from "@/lib/utils";

export interface Puzzle {
  file: string;
  report: string;
  code: string[];
  /** The line with the bug, from 1. */
  bug: number;
  fixed: string;
  why: string;
  test: string;
}

interface PuzzleCardProps {
  puzzle: Puzzle;
  label: string;
  onFound?: (isFirstGuess: boolean) => void;
  /** What to do next. Shown once the line is found. */
  children?: React.ReactNode;
  className?: string;
}

/** A few lines of code with one bug to point out. Needs no account and no server. */
export function PuzzleCard({ puzzle, label, onFound, children, className }: PuzzleCardProps) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [found, setFound] = useState(false);

  const guess = (line: number) => {
    if (found || wrong.includes(line)) return;
    if (line !== puzzle.bug) return setWrong([...wrong, line]);
    setFound(true);
    onFound?.(wrong.length === 0);
  };

  return (
    <div className={cn("relative overflow-hidden rounded-2xl border bg-card", className)}>
      <div className="border-b bg-card p-4 sm:px-5">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-0.5 pr-24 text-lg leading-snug font-semibold text-pretty">{puzzle.report}</p>
      </div>

      <CodeLines
        code={puzzle.code}
        label={`${puzzle.file}. Pick the line with the bug.`}
        onPick={guess}
        wrong={wrong}
        bug={found ? { line: puzzle.bug, fixed: puzzle.fixed } : undefined}
      />

      <div
        className={cn(
          "flex items-center gap-2 border-t px-4 py-2.5 text-sm font-medium sm:px-5",
          found ? "bg-pass text-white dark:text-black" : "bg-brand text-white",
        )}
      >
        {found ? <Check className="size-4 shrink-0" /> : <X className="size-4 shrink-0" />}
        <span className="sr-only">{found ? "Test passing:" : "Test failing:"}</span>
        {puzzle.test}
      </div>

      <div className="min-h-32 p-4 sm:px-5" aria-live="polite">
        {found ? (
          <>
            <p className="text-sm leading-relaxed">
              <strong>{wrong.length === 0 ? "First guess." : "That's the one."}</strong>{" "}
              <Prose>{puzzle.why}</Prose>
            </p>
            {children}
          </>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {wrong.length === 0
              ? "One line is wrong. Click it."
              : wrong.length === 1
                ? "Not that one. Read the report again: what exactly goes wrong, and when?"
                : "Still not it. Follow one example through the code by hand."}
          </p>
        )}
      </div>
    </div>
  );
}
