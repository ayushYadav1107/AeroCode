import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { requirePageUser } from "@/features/auth/require-user";
import { DailyCard } from "@/features/challenges/components/daily-card";
import { PracticeButton } from "@/features/challenges/components/practice-button";
import { getDaily } from "@/features/challenges/libs/daily";
import { practiceBugs } from "@/features/challenges/libs/practice";
import { getSolved } from "@/features/challenges/libs/store";
import { SKILL_IDS, SKILLS } from "@/features/challenges/skills";

export const metadata: Metadata = { title: "Practice" };

export default async function PracticePage() {
  const user = await requirePageUser();
  const [bugs, solved] = await Promise.all([practiceBugs(), getSolved(user.id)]);
  const daily = await getDaily(solved);

  const done = new Set(solved.map((item) => item.slug));
  const skills = SKILL_IDS.map((skill) => {
    const all = bugs.filter((bug) => bug.skill === skill);
    return { skill, total: all.length, fixed: all.filter((bug) => done.has(bug.slug)).length };
  }).filter(({ total }) => total > 0);

  return (
    <>
      <PageHeader title="Practice">
        The monkey takes code that works and breaks one small thing. There are {bugs.length} of these bugs, and the
        tests catch every one of them.
      </PageHeader>

      <DailyCard {...daily} />

      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight">As many as you like</h2>
            <p className="mt-1 text-sm text-muted-foreground">Pick what to work on, or take whatever comes.</p>
          </div>
          <PracticeButton variant="brand" size="lg" className="px-4">
            Surprise me
          </PracticeButton>
        </div>

        <ul className="mt-5 divide-y rounded-xl border bg-card">
          {skills.map(({ skill, total, fixed }) => (
            <li key={skill} className="flex items-center gap-4 px-4 py-4 sm:px-5">
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">
                  <Link href={`/guide/${skill}`} className="underline-offset-4 hover:underline">
                    {SKILLS[skill].label}
                  </Link>
                </h3>
                <p className="text-sm text-muted-foreground">{SKILLS[skill].blurb}</p>
              </div>
              <p className="shrink-0 text-sm text-muted-foreground tabular-nums">
                {fixed} of {total}
              </p>
              <PracticeButton skill={skill} variant="outline">
                Start
              </PracticeButton>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
