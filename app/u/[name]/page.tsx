import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DifficultyBadge } from "@/features/challenges/components/badges";
import { ActivityGrid } from "@/features/challenges/components/stats/activity-grid";
import { SkillBars } from "@/features/challenges/components/stats/skill-bars";
import { formatTime, plural } from "@/features/challenges/format";
import { SKILLS } from "@/features/challenges/skills";
import { Footer } from "@/features/home/components/footer";
import { Header } from "@/features/home/components/header";
import { getProfile } from "@/features/profile/load";

interface Props {
  params: Promise<{ name: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getProfile((await params).name);
  if (!profile) return {};
  const { stats } = profile;
  return {
    title: profile.name,
    description: `${profile.name} has fixed ${plural(stats.solved, "bug")} on AeroCode and is at level ${stats.level}.`,
  };
}

const monthYear = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });

export default async function ProfilePage({ params }: Props) {
  const profile = await getProfile((await params).name);
  if (!profile) notFound();
  const { name, image, since, stats, bestRound, recent } = profile;

  const figures = [
    [String(stats.solved), "bugs fixed"],
    [stats.accuracy === null ? "–" : `${Math.round(stats.accuracy * 100)}%`, "found on the first guess"],
    [bestRound ? String(bestRound) : "–", "found in a three-minute round"],
    [String(stats.longestStreak), "days in a row at best"],
  ];

  return (
    <>
      <Header />
      <main>
        <section className="bg-brand text-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-6 px-5 py-12">
            <Avatar className="size-24 ring-4 ring-white/30">
              <AvatarImage src={image ?? undefined} alt="" />
              <AvatarFallback className="text-3xl text-foreground">{name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-4xl font-bold tracking-tight">{name}</h1>
              <p className="mt-1">
                Level {stats.level}, {stats.points} points. Debugging since {monthYear.format(since)}.
              </p>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-5 py-10">
          <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {figures.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-4xl font-bold tracking-tight tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-12 grid gap-10 lg:grid-cols-2">
            <section>
              <h2 className="text-xl font-bold tracking-tight">Strengths</h2>
              <p className="mt-1 mb-5 text-sm text-muted-foreground">
                Bugs fixed by kind, and how often the first guess at the line was right.
              </p>
              <SkillBars skills={stats.skills} />
            </section>
            <section>
              <h2 className="text-xl font-bold tracking-tight">Activity</h2>
              <p className="mt-1 mb-5 text-sm text-muted-foreground">The last 18 weeks.</p>
              <ActivityGrid activity={stats.activity} />
            </section>
          </div>

          {recent.length > 0 && (
            <section className="mt-12">
              <h2 className="text-xl font-bold tracking-tight">Latest fixes</h2>
              <ul className="mt-4 divide-y rounded-xl border">
                {recent.map((item) => (
                  <li key={item.slug} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                    <span className="min-w-0 flex-1 font-medium">{item.title}</span>
                    <span className="text-muted-foreground">{SKILLS[item.skill].label}</span>
                    <DifficultyBadge difficulty={item.difficulty} />
                    <span className="text-muted-foreground tabular-nums">
                      {formatTime(item.seconds)}, {plural(item.hints, "hint")}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-muted p-6">
            <p className="text-lg font-semibold">Think you can find them faster?</p>
            <Button variant="brand" size="lg" className="px-4" asChild>
              <Link href="/challenges">Try a challenge</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
