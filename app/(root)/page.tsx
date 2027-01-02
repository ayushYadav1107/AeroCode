import Link from "next/link";
import { ArrowRight, Bot, Crosshair, FileDiff, FlaskConical, History, Link2, MonitorPlay } from "lucide-react";
import { Monkey } from "@/components/monkey";
import { Button } from "@/components/ui/button";
import { currentUser } from "@/features/auth/actions";
import { Diff } from "@/features/challenges/components/diff";
import { TestBar } from "@/features/challenges/components/workspace/test-results";
import { CHALLENGE_SLUGS, PRACTICE } from "@/features/challenges/libs/load";
import { SKILL_IDS, SKILLS } from "@/features/challenges/skills";
import { ReplayDemo } from "@/features/home/components/replay-demo";
import { SpotTheBug } from "@/features/home/components/spot-the-bug";

const STEPS = [
  {
    icon: Bot,
    title: "Read the report",
    body: "It says what people see, not what's wrong with the code. Just like at work.",
  },
  {
    icon: Crosshair,
    title: "Pin the line",
    body: "Commit to a theory before you touch anything. We check your guess and keep score.",
  },
  {
    icon: FlaskConical,
    title: "Fix it",
    body: "A real Node project with tests, a terminal and a replay of every step, running in your browser.",
  },
  {
    icon: FileDiff,
    title: "See how you did",
    body: "Your fix next to the original, and every step you took to get there.",
  },
];

const WORKING = `export function price(groupSize, perSeat) {
  const total = groupSize * perSeat;
  return groupSize >= 8 ? total * 0.85 : total;
}`;
const BROKEN = WORKING.replace(">=", ">");
const CAUGHT = [true, true, true, true, false, true].map((ok, i) => ({ name: String(i), ok }));

export default async function Home() {
  const user = await currentUser();
  const practiceCount = Object.values(PRACTICE).flat().length;

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-28 px-5 pt-14 pb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-32">
        <div>
          <h1 className="text-5xl leading-[1.02] font-extrabold tracking-tight text-balance sm:text-6xl">
            Get good at finding out what&apos;s wrong
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-pretty text-muted-foreground">
            AI writes more of our code every year. Somebody still has to work out why it broke. AeroCode is where you
            practise that, on small projects with one hidden bug each.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button variant="brand" size="lg" className="h-11 px-5 text-base" asChild>
              <Link href={user ? "/dashboard" : "/challenges"}>
                {user ? "Carry on" : "Start for free"}
                <ArrowRight />
              </Link>
            </Button>
            <p className="text-sm text-muted-foreground">Or try one right here, no account needed.</p>
          </div>
        </div>
        <SpotTheBug isSignedIn={Boolean(user)} />
      </section>

      <section className="bg-brand text-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <h2 className="max-w-2xl text-4xl font-bold tracking-tight text-balance">
            Most practice sites teach you to write code. This one teaches you to read it.
          </h2>
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, body }) => (
              <li key={title}>
                <Icon className="size-8" strokeWidth={1.75} />
                <h3 className="mt-4 text-xl font-bold tracking-tight">{title}</h3>
                <p className="mt-1.5 leading-relaxed">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-10 px-5 py-20 *:min-w-0 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <ReplayDemo />
        <div className="lg:order-first lg:max-w-md">
          <History className="size-8 text-brand-ink" strokeWidth={1.75} />
          <h2 className="mt-4 text-4xl font-bold tracking-tight text-balance">Go back to where it went wrong</h2>
          <p className="mt-4 text-lg leading-relaxed text-pretty text-muted-foreground">
            Replay any failing test line by line, in both directions. Every variable shows what it was at that moment,
            and one click takes you to the line that made it so.
          </p>
          <p className="mt-4 text-lg leading-relaxed text-pretty text-muted-foreground">
            Try it: step forward and watch what happens to <code className="font-mono text-base text-foreground">sum</code>.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-12 border-t px-5 py-20 *:min-w-0 lg:grid-cols-2">
        <div>
          <Monkey width={96} />
          <h2 className="mt-5 text-4xl font-bold tracking-tight text-balance">It doesn&apos;t run out of bugs</h2>
          <p className="mt-4 max-w-lg text-lg leading-relaxed text-pretty text-muted-foreground">
            Besides {CHALLENGE_SLUGS.length}{" "}
            hand-written challenges, there&apos;s a monkey. It takes code that works,
            makes one small change a person could have made, and runs the tests. Changes that no test notices are thrown
            away. {practiceCount} have made the cut so far.
          </p>
          <p className="mt-4 max-w-lg text-lg leading-relaxed text-pretty text-muted-foreground">
            Everyone gets the same one each day, and you can have as many more as you like. In a hurry? See how many you
            can find in a three-minute{" "}
            <Link href="/speed-round" className="text-foreground underline underline-offset-4">
              speed round
            </Link>
            .
          </p>
        </div>
        <div className="space-y-4">
          <Diff before={WORKING} after={BROKEN} label="What the monkey did to seats.js" />
          <div className="flex items-center justify-between rounded-lg border px-4 py-3 text-sm">
            <span>&ldquo;The discount starts at exactly eight people&rdquo; fails. Kept.</span>
            <TestBar tests={CAUGHT} />
          </div>
        </div>
      </section>

      <section className="border-y bg-muted/50">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div>
            <h2 className="text-4xl font-bold tracking-tight text-balance">Know which bugs get past you</h2>
            <p className="mt-4 text-lg leading-relaxed text-pretty text-muted-foreground">
              Every challenge belongs to one of eight kinds of bug. Your profile shows which ones you spot at once and
              which ones you circle around, and suggests what to work on next. The ones you miss come back a few days
              later.
            </p>
          </div>
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {SKILL_IDS.map((skill) => (
              <div key={skill} className="border-t-2 border-foreground pt-3">
                <dt className="font-bold">
                  <Link href={`/guide/${skill}`} className="underline-offset-4 hover:underline">
                    {SKILLS[skill].label}
                  </Link>
                </dt>
                <dd className="text-muted-foreground">{SKILLS[skill].blurb}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-x-14 gap-y-12 px-5 py-20 md:grid-cols-2">
        <div>
          <Link2 className="size-8 text-brand-ink" strokeWidth={1.75} />
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-balance">Use your own code</h2>
          <p className="mt-3 text-lg leading-relaxed text-pretty text-muted-foreground">
            Paste a file and its tests, or the bug that took your team down last week. You get a link to send to a
            friend, a teammate or someone you&apos;re interviewing, and you see how each of them tracked it down.
          </p>
          <Button variant="outline" size="lg" className="mt-5 px-4" asChild>
            <Link href="/create">Make a challenge</Link>
          </Button>
        </div>
        <div>
          <MonitorPlay className="size-8 text-brand-ink" strokeWidth={1.75} />
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-balance">Build things too</h2>
          <p className="mt-3 text-lg leading-relaxed text-pretty text-muted-foreground">
            Playgrounds are full projects in the same editor: React, Next.js, Vue, Angular, Express or Hono, or any
            public GitHub repository, with a live preview, a terminal and AI help.
          </p>
          <Button variant="outline" size="lg" className="mt-5 px-4" asChild>
            <Link href="/dashboard/playgrounds">Open a playground</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
