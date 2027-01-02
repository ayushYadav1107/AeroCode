import Link from "next/link";
import { ArrowRight, CircleCheck } from "lucide-react";
import { Monkey } from "@/components/monkey";
import { Button } from "@/components/ui/button";
import { formatTime, plural } from "../format";
import { SKILLS } from "../skills";
import type { Solved } from "../libs/stats";
import type { Challenge } from "../types";

interface DailyCardProps {
  challenge: Pick<Challenge, "slug" | "title" | "summary" | "skill" | "difficulty">;
  solved?: Solved;
  /** How many people have fixed it. */
  fixedBy: number;
}

export function DailyCard({ challenge, solved, fixedBy }: DailyCardProps) {
  return (
    <section className="relative flex min-h-56 flex-col overflow-hidden rounded-2xl bg-brand p-6 text-white">
      <h2 className="text-sm font-semibold">Today&apos;s bug</h2>
      <p className="mt-2 max-w-md text-3xl font-bold tracking-tight text-balance">{challenge.title}</p>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-pretty">{challenge.summary}</p>

      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-6 text-sm sm:pr-52">
        {solved ? (
          <p className="flex items-center gap-2 font-semibold">
            <CircleCheck className="size-5" />
            You fixed it in {formatTime(solved.seconds)} with {plural(solved.hints, "hint")}
          </p>
        ) : (
          <Button size="lg" className="bg-white px-4 text-black hover:bg-white/85" asChild>
            <Link href={`/challenges/${challenge.slug}`}>
              Find it
              <ArrowRight />
            </Link>
          </Button>
        )}
        <p>
          {solved ? (
            <>
              The next one arrives at midnight UTC.{" "}
              <Link href={`/challenges/${challenge.slug}`} className="underline underline-offset-4">
                See your debrief
              </Link>
            </>
          ) : fixedBy > 0 ? (
            `${fixedBy} ${fixedBy === 1 ? "person has" : "people have"} fixed it`
          ) : (
            `${SKILLS[challenge.skill].label}, ${challenge.difficulty.toLowerCase()}. Nobody has fixed it yet.`
          )}
        </p>
      </div>

      {/* White outline, because the mascot is the same red as the card. */}
      <Monkey
        width={190}
        className="aero-peek absolute right-4 -bottom-8 hidden [filter:drop-shadow(0_0_0.5px_white)_drop-shadow(0_0_1.5px_white)] sm:block"
      />
    </section>
  );
}
