import type { Metadata } from "next";
import { ChallengeList } from "@/features/challenges/components/challenge-list";
import { CHALLENGE_SLUGS, readChallenge } from "@/features/challenges/libs/load";

export const metadata: Metadata = {
  title: { absolute: "Debugging challenges - AeroCode" },
  description: "Small projects with one hidden bug each. Find it, fix it and get the tests passing, all in your browser.",
};

export default async function ChallengesPage() {
  const challenges = await Promise.all(
    CHALLENGE_SLUGS.map(async (slug) => {
      const { title, summary, difficulty, minutes } = (await readChallenge(slug)).challenge;
      return { slug, title, summary, difficulty, minutes };
    }),
  );

  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl px-5 py-16">
      <h1 className="text-4xl font-bold tracking-tight">Debugging challenges</h1>
      <p className="mt-3 mb-10 max-w-xl text-muted-foreground">
        Each project has one hidden bug. Read the bug report, fix the code and get every
        test passing. Everything runs in your browser, and you don&apos;t need an account.
      </p>

      <ChallengeList challenges={challenges} />
    </div>
  );
}
