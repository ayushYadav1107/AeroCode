import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Prose } from "@/components/prose";
import { Button } from "@/components/ui/button";
import { currentUser } from "@/features/auth/actions";
import { DifficultyBadge } from "@/features/challenges/components/badges";
import { PracticeButton } from "@/features/challenges/components/practice-button";
import { CHALLENGE_SLUGS, readChallenge } from "@/features/challenges/libs/load";
import { isSkill, SKILL_IDS, SKILLS } from "@/features/challenges/skills";
import { GUIDES } from "@/features/guide/guides";
import { PuzzleCard } from "@/features/home/components/puzzle-card";

interface Props {
  params: Promise<{ skill: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { skill } = await params;
  return isSkill(skill) ? { title: `${SKILLS[skill].label} bugs`, description: GUIDES[skill].intro } : {};
}

export default async function GuidePage({ params }: Props) {
  const { skill } = await params;
  if (!isSkill(skill)) notFound();

  const { intro, puzzle, signs, steps, prevent } = GUIDES[skill];
  const [user, all] = await Promise.all([currentUser(), Promise.all(CHALLENGE_SLUGS.map(readChallenge))]);
  const challenges = all.map((item) => item!.challenge).filter((challenge) => challenge.skill === skill);
  const next = SKILL_IDS[(SKILL_IDS.indexOf(skill) + 1) % SKILL_IDS.length];

  return (
    <article>
      <Link href="/guide" className="text-sm font-medium text-muted-foreground hover:text-foreground">
        Field guide
      </Link>
      <h1 className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">{SKILLS[skill].label}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-pretty">{intro}</p>

      <div className="mt-10 grid items-start gap-x-12 gap-y-10 *:min-w-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <PuzzleCard puzzle={puzzle} label="Find it first" />
        <section>
          <h2 className="text-2xl font-bold tracking-tight">Suspect it when</h2>
          <ul className="mt-4 space-y-3">
            {signs.map((sign) => (
              <li key={sign} className="border-l-4 border-brand pl-4 leading-relaxed">
                <Prose>{sign}</Prose>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-14">
        <h2 className="text-2xl font-bold tracking-tight">How to track it down</h2>
        <ol className="mt-5 grid gap-x-12 gap-y-7 sm:grid-cols-2">
          {steps.map(([action, detail], i) => (
            <li key={action} className="flex gap-4">
              <span className="w-6 shrink-0 text-3xl leading-none font-extrabold text-brand-ink tabular-nums">{i + 1}</span>
              <div>
                <h3 className="font-bold">{action}</h3>
                <p className="mt-1 leading-relaxed text-pretty text-muted-foreground">
                  <Prose>{detail}</Prose>
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14 rounded-2xl bg-muted p-6 sm:p-8">
        <h2 className="text-xl font-bold tracking-tight">Keep it from coming back</h2>
        <p className="mt-2 max-w-2xl leading-relaxed text-pretty">
          <Prose>{prevent}</Prose>
        </p>
      </section>

      <section className="mt-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-bold tracking-tight">Now find some</h2>
          {user ? (
            <PracticeButton skill={skill} variant="brand" size="lg" className="px-4">
              Practise this kind
            </PracticeButton>
          ) : (
            <Button variant="brand" size="lg" className="px-4" asChild>
              <Link href="/practice">Practise this kind</Link>
            </Button>
          )}
        </div>
        <ul className="mt-4 divide-y rounded-xl border bg-card">
          {challenges.map(({ slug, title, summary, difficulty }) => (
            <li key={slug} className="relative flex items-center gap-4 px-4 py-3.5 hover:bg-muted/50 sm:px-5">
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">
                  <Link href={`/challenges/${slug}`} className="after:absolute after:inset-0">
                    {title}
                  </Link>
                </h3>
                <p className="text-sm text-muted-foreground">{summary}</p>
              </div>
              <DifficultyBadge difficulty={difficulty} />
            </li>
          ))}
        </ul>
      </section>

      <Link
        href={`/guide/${next}`}
        className="mt-10 flex items-center justify-end gap-2 text-lg font-bold tracking-tight hover:text-brand-ink"
      >
        Next: {SKILLS[next].label}
        <ArrowRight className="size-5" />
      </Link>
    </article>
  );
}
