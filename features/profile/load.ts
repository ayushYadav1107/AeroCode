import { cache } from "react";
import { summarize } from "@/features/challenges/libs/stats";
import { getSolved } from "@/features/challenges/libs/store";
import { bestRound as getBestRound } from "@/features/speed-round/board";
import { db } from "@/lib/db";

/** What everyone may see. Null when the profile doesn't exist or isn't public. */
export const getProfile = cache(async (name: string) => {
  const profile = await db.profile.findUnique({
    where: { id: name.toLowerCase() },
    select: { userId: true, user: { select: { name: true, image: true, createdAt: true } } },
  });
  if (!profile) return null;

  const [solved, bestRound] = await Promise.all([getSolved(profile.userId), getBestRound(profile.userId)]);
  return {
    name: profile.user.name ?? name,
    image: profile.user.image,
    since: profile.user.createdAt,
    stats: summarize(solved),
    bestRound,
    // Challenges people share by link are private, so their titles stay out of this.
    recent: solved.filter(({ slug }) => !slug.startsWith("shared-")).slice(0, 8),
  };
});
