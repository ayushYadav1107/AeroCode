"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CircleDashed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { formatTime, plural } from "../format";
import { SKILL_IDS, SKILLS, type Skill } from "../skills";
import type { Challenge, Difficulty } from "../types";

export interface ListedChallenge
  extends Pick<Challenge, "slug" | "title" | "summary" | "difficulty" | "minutes" | "skill"> {
  solved?: { seconds: number; hints: number };
  isStarted: boolean;
}

const LEVELS: Difficulty[] = ["Easy", "Medium", "Hard"];

export function ChallengeList({ challenges }: { challenges: ListedChallenge[] }) {
  const [skill, setSkill] = useState<Skill | null>(null);
  const [hideSolved, setHideSolved] = useState(false);

  const shown = challenges.filter(
    (challenge) => (!skill || challenge.skill === skill) && !(hideSolved && challenge.solved),
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <FilterButton isActive={skill === null} onClick={() => setSkill(null)}>
          All
        </FilterButton>
        {SKILL_IDS.map((id) => (
          <FilterButton key={id} isActive={skill === id} onClick={() => setSkill(id)}>
            {SKILLS[id].label}
          </FilterButton>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Switch id="hide-solved" checked={hideSolved} onCheckedChange={setHideSolved} />
        <Label htmlFor="hide-solved">Hide the ones I&apos;ve fixed</Label>
      </div>

      {shown.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">
          You&apos;ve fixed everything here. <Link href="/practice" className="underline underline-offset-4">Practice</Link> has
          more.
        </p>
      ) : (
        LEVELS.map((level) => {
          const here = shown.filter(({ difficulty }) => difficulty === level);
          if (here.length === 0) return null;
          return (
            <section key={level} className="mt-8 first-of-type:mt-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-bold tracking-tight">{level}</h2>
                <Progress challenges={here} />
              </div>
              <ol className="mt-3 divide-y rounded-xl border bg-card">
                {here.map((challenge) => (
                  <ChallengeRow key={challenge.slug} challenge={challenge} />
                ))}
              </ol>
            </section>
          );
        })
      )}
    </>
  );
}

/** One block per challenge, filled in once it is fixed. */
function Progress({ challenges }: { challenges: ListedChallenge[] }) {
  const fixed = challenges.filter(({ solved }) => solved).length;
  return (
    <p className="flex items-center gap-3 text-sm text-muted-foreground tabular-nums">
      <span className="flex gap-0.5" aria-hidden>
        {challenges.map(({ slug, solved }) => (
          <span key={slug} className={cn("h-2.5 w-2 rounded-sm sm:w-4", solved ? "bg-pass" : "bg-border")} />
        ))}
      </span>
      {fixed} of {challenges.length} fixed
    </p>
  );
}

function ChallengeRow({ challenge }: { challenge: ListedChallenge }) {
  return (
    <li className="relative flex items-center gap-4 px-4 py-4 first:rounded-t-xl last:rounded-b-xl hover:bg-muted/50 sm:px-5">
      <Status challenge={challenge} />
      <div className="min-w-0 flex-1 items-center gap-6 sm:flex">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">
            {/* The whole row is the link's target. */}
            <Link href={`/challenges/${challenge.slug}`} className="after:absolute after:inset-0">
              {challenge.title}
            </Link>
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{challenge.summary}</p>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground sm:mt-0 sm:w-44 sm:flex-col sm:text-right">
          <span className="font-medium text-foreground">{SKILLS[challenge.skill].label}</span>
          <span>
            {challenge.solved
              ? `Fixed in ${formatTime(challenge.solved.seconds)} with ${plural(challenge.solved.hints, "hint")}`
              : `About ${challenge.minutes} min`}
          </span>
        </div>
      </div>
    </li>
  );
}

function Status({ challenge: { solved, isStarted } }: { challenge: ListedChallenge }) {
  if (solved) {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-pass text-white dark:text-black">
        <Check className="size-4" aria-label="Fixed" />
      </span>
    );
  }
  return (
    <CircleDashed
      className={cn("size-7 shrink-0", isStarted ? "text-brand-ink" : "text-muted-foreground")}
      aria-label={isStarted ? "Started" : "Not started"}
    />
  );
}

function FilterButton({
  isActive,
  onClick,
  children,
}: {
  isActive: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button size="sm" variant={isActive ? "default" : "outline"} aria-pressed={isActive} onClick={onClick}>
      {children}
    </Button>
  );
}
