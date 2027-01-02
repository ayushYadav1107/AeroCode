import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requirePageUser } from "@/features/auth/require-user";
import { ChallengeList } from "@/features/challenges/components/challenge-list";
import { CHALLENGE_SLUGS, readChallenge } from "@/features/challenges/libs/load";
import { getSolved, getUnfinished } from "@/features/challenges/libs/store";

export const metadata: Metadata = { title: "Challenges" };

export default async function ChallengesPage() {
  const user = await requirePageUser();
  const [found, solved, unfinished] = await Promise.all([
    Promise.all(CHALLENGE_SLUGS.map(readChallenge)),
    getSolved(user.id),
    getUnfinished(user.id),
  ]);

  const challenges = found.map((item) => {
    const { slug, title, summary, difficulty, minutes, skill } = item!.challenge;
    const mine = solved.find((other) => other.slug === slug);
    return {
      slug,
      title,
      summary,
      difficulty,
      minutes,
      skill,
      solved: mine && { seconds: mine.seconds, hints: mine.hints },
      isStarted: unfinished.some((other) => other.slug === slug),
    };
  });
  const fixed = challenges.filter((challenge) => challenge.solved).length;

  return (
    <>
      <PageHeader title="Challenges">
        Small projects with one hidden bug each. Read the bug report, pin the line you suspect, then fix it until every
        test passes. {fixed > 0 && `You've fixed ${fixed} of ${challenges.length}.`}
      </PageHeader>
      <ChallengeList challenges={challenges} />
    </>
  );
}
