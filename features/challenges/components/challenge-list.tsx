"use client";

import Link from "next/link";
import { ArrowRight, CircleCheck, Clock } from "lucide-react";
import type { Challenge } from "../types";
import { formatHints, formatTime, useChallengeProgress } from "../hooks/useChallengeProgress";
import { DifficultyBadge } from "./difficulty-badge";

type ListedChallenge = Pick<
  Challenge,
  "slug" | "title" | "summary" | "difficulty" | "minutes"
>;

export function ChallengeList({ challenges }: { challenges: ListedChallenge[] }) {
  const bySlug = useChallengeProgress((state) => state.bySlug);

  return (
    <ol className="grid gap-4">
      {challenges.map((challenge) => {
        const solved = bySlug[challenge.slug]?.solved;

        return (
          <li key={challenge.slug}>
            <Link
              href={`/challenges/${challenge.slug}`}
              className="group flex items-center gap-4 rounded-xl border bg-card/80 p-5 transition-colors hover:border-[#E93F3F]/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold">{challenge.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{challenge.summary}</p>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <DifficultyBadge difficulty={challenge.difficulty} />
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" />
                    About {challenge.minutes} min
                  </span>
                  {solved && (
                    <span className="flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                      <CircleCheck className="size-3.5" />
                      Fixed in {formatTime(solved.seconds)} with {formatHints(solved.hints)}
                    </span>
                  )}
                </div>
              </div>

              <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-[#E93F3F]" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
