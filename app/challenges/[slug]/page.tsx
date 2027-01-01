import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChallengeWorkspace } from "@/features/challenges/components/challenge-workspace";
import { CHALLENGE_SLUGS, getChallenge } from "@/features/challenges/libs/load";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ beat?: string | string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const challenge = await getChallenge((await params).slug);
  if (!challenge) return {};

  return {
    title: `${challenge.title} - AeroCode`,
    description: `${challenge.summary} Can you find the bug?`,
  };
}

export default async function ChallengePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const challenge = await getChallenge(slug);
  if (!challenge) notFound();

  // Set by the "Copy result" link. Anyone can edit it, so it is only a target to beat.
  const beat = Number((await searchParams).beat);
  const next = CHALLENGE_SLUGS[CHALLENGE_SLUGS.indexOf(slug) + 1];

  return (
    <ChallengeWorkspace
      key={slug}
      challenge={challenge}
      nextSlug={next}
      timeToBeat={Number.isInteger(beat) && beat > 0 && beat < 86_400 ? beat : undefined}
    />
  );
}
