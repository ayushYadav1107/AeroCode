import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/features/auth/require-user";
import { Workspace } from "@/features/challenges/components/workspace";
import { CHALLENGE_SLUGS } from "@/features/challenges/libs/load";
import { findChallenge, getAttempt, getSolved, toState } from "@/features/challenges/libs/store";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ beat?: string | string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await findChallenge((await params).slug);
  return found ? { title: found.challenge.title } : {};
}

export default async function ChallengePage({ params, searchParams }: Props) {
  const [{ slug }, { beat }, user] = await Promise.all([params, searchParams, requirePageUser()]);
  const [found, attempt, solved] = await Promise.all([
    findChallenge(slug),
    getAttempt(user.id, slug),
    getSolved(user.id),
  ]);
  if (!found) notFound();

  const done = new Set(solved.map((item) => item.slug));
  const after = CHALLENGE_SLUGS.indexOf(slug) + 1;
  const isCurated = after > 0;
  const next = [...CHALLENGE_SLUGS.slice(after), ...CHALLENGE_SLUGS.slice(0, after - 1)].find((other) => !done.has(other));

  // Set by the "Copy result" link. Anyone can edit it, so it is only a target to beat.
  const time = Number(beat);

  return (
    <Workspace
      key={slug}
      challenge={found.challenge}
      saved={toState(attempt, found.answer)}
      author={found.author?.id === user.id ? undefined : (found.author && (found.author.name ?? "someone"))}
      nextSlug={isCurated ? next : undefined}
      timeToBeat={Number.isInteger(time) && time > 0 && time < 86_400 ? time : undefined}
    />
  );
}
