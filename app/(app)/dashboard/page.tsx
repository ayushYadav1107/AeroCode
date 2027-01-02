import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Flame, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requirePageUser } from "@/features/auth/require-user";
import { DifficultyBadge } from "@/features/challenges/components/badges";
import { DailyCard } from "@/features/challenges/components/daily-card";
import { ActivityGrid } from "@/features/challenges/components/stats/activity-grid";
import { ReviewList } from "@/features/challenges/components/review-list";
import { SkillBars } from "@/features/challenges/components/stats/skill-bars";
import { formatTime } from "@/features/challenges/format";
import { getDaily } from "@/features/challenges/libs/daily";
import { CHALLENGE_SLUGS, readChallenge } from "@/features/challenges/libs/load";
import { summarize, weakestSkill } from "@/features/challenges/libs/stats";
import { getDue, getSolved, getUnfinished } from "@/features/challenges/libs/store";
import { SKILLS } from "@/features/challenges/skills";
import type { Difficulty } from "@/features/challenges/types";
import { getBoard } from "@/features/speed-round/board";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

/** What to do next: carry on, or the hand-written challenge for the weakest skill. */
async function suggest(done: Set<string>, skill: string) {
  const open = await Promise.all(CHALLENGE_SLUGS.filter((slug) => !done.has(slug)).map(readChallenge));
  const all = open.map((item) => item!.challenge);
  return all.find((challenge) => challenge.skill === skill) ?? all[0];
}

export default async function DashboardPage() {
  const user = await requirePageUser();
  const [solved, unfinished, due] = await Promise.all([getSolved(user.id), getUnfinished(user.id), getDue(user.id)]);
  const stats = summarize(solved);
  const weakest = weakestSkill(stats);
  const [daily, suggested, { best, top }] = await Promise.all([
    getDaily(solved),
    suggest(new Set([...solved, ...unfinished].map(({ slug }) => slug)), weakest),
    getBoard(user.id),
  ]);

  return (
    <>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">
        {stats.solved === 0 ? "Ready for your first bug?" : `Welcome back, ${user.name?.split(" ")[0] ?? "there"}`}
      </h1>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <DailyCard {...daily} />

        <section className="flex flex-col justify-between gap-6 rounded-2xl border bg-card p-6" aria-label="Your progress">
          <div className="flex items-center gap-4">
            <Flame className={stats.streak > 0 ? "size-10 text-brand-ink" : "size-10 text-muted-foreground/40"} />
            <div>
              <p className="text-3xl font-bold tracking-tight tabular-nums">
                {stats.streak} {stats.streak === 1 ? "day" : "days"}
              </p>
              <p className="text-sm text-muted-foreground">
                {stats.solvedToday
                  ? `in a row. Longest: ${stats.longestStreak}`
                  : stats.streak > 0
                    ? "in a row. Fix one today"
                    : "Fix one bug to start a streak"}
              </p>
            </div>
          </div>
          <div>
            <p className="flex items-baseline justify-between text-sm">
              <span className="text-lg font-bold">Level {stats.level}</span>
              <span className="text-muted-foreground tabular-nums">
                {stats.points} of {stats.to} points
              </span>
            </p>
            <div className="mt-2 h-2.5 rounded-sm bg-border">
              <div
                className="h-full rounded-sm bg-pass"
                style={{ width: `${((stats.points - stats.from) / (stats.to - stats.from)) * 100}%` }}
              />
            </div>
          </div>
        </section>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-5">
          {due.length > 0 && <ReviewList due={due} />}
          <section className="flex-1 rounded-2xl border bg-card p-6">
            <h2 className="text-lg font-bold tracking-tight">{unfinished.length > 0 ? "Carry on" : "Up next"}</h2>
            <ul className="mt-3 divide-y">
              {unfinished.slice(0, 3).map((item) => (
                <NextRow key={item.slug} {...item} difficulty={item.difficulty as Difficulty} note={`${formatTime(item.seconds)} so far`} />
              ))}
              {suggested && (
                <NextRow
                  {...suggested}
                  note={
                    suggested.skill === weakest && stats.solved > 0
                      ? stats.skills.some(({ skill, solved }) => skill === weakest && solved > 0)
                        ? `Practises what gets past you most: ${SKILLS[weakest].label.toLowerCase()}`
                        : `A kind you haven't tried yet: ${SKILLS[weakest].label.toLowerCase()}`
                      : suggested.summary
                  }
                />
              )}
            </ul>
          </section>
        </div>

        <section className="flex flex-col rounded-2xl bg-foreground p-6 text-background">
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Zap className="size-5" />
            Speed round
          </h2>
          <p className="mt-2 text-sm leading-relaxed">
            {best > 0
              ? `Three minutes, three misses. Your best is ${best} ${best === 1 ? "bug" : "bugs"}.`
              : "How many bugs can you find in three minutes? It works on a phone too."}
          </p>
          <Button variant="brand" className="mt-4 self-start" asChild>
            <Link href="/speed-round">{best > 0 ? "Beat it" : "Play"}</Link>
          </Button>
          {top.length > 0 && (
            <div className="mt-auto pt-6">
              <h3 className="text-sm font-semibold">This week</h3>
              <ol className="mt-2 divide-y divide-background/20 border-t border-background/20 text-sm">
                {top.slice(0, 5).map(({ name, profile, best, isMe }, i) => (
                  <li key={profile} className={cn("flex gap-3 py-2", isMe && "font-bold")}>
                    <span className="w-3 tabular-nums">{i + 1}</span>
                    <Link href={`/u/${profile}`} className="min-w-0 flex-1 truncate underline-offset-4 hover:underline">
                      {isMe ? "You" : name}
                    </Link>
                    <span className="tabular-nums">{best}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </div>

      {stats.solved > 0 && (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border bg-card p-6">
            <h2 className="text-lg font-bold tracking-tight">What you&apos;re good at</h2>
            <p className="mt-1 mb-5 text-sm text-muted-foreground">
              Bugs fixed, and how often your first guess at the line was right.
            </p>
            <SkillBars skills={stats.skills} />
          </section>
          <section className="rounded-2xl border bg-card p-6">
            <h2 className="text-lg font-bold tracking-tight">Days you practised</h2>
            <p className="mt-1 mb-5 text-sm text-muted-foreground">
              {stats.solved} fixed in total, {stats.noHints} without hints.
            </p>
            <ActivityGrid activity={stats.activity} />
          </section>
        </div>
      )}
    </>
  );
}

function NextRow({ slug, title, difficulty, note }: { slug: string; title: string; difficulty: Difficulty; note: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 last:pb-0 sm:flex-nowrap">
      <div className="w-full min-w-0 sm:w-auto sm:flex-1">
        <p className="truncate font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{note}</p>
      </div>
      <DifficultyBadge difficulty={difficulty} />
      <Button variant="outline" asChild>
        <Link href={`/challenges/${slug}`} aria-label={`Open ${title}`}>
          Open
          <ArrowRight />
        </Link>
      </Button>
    </li>
  );
}
