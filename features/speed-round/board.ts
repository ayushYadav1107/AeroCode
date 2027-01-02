// Server code only.
import { weekNumber } from "@/features/challenges/libs/stats";
import { db } from "@/lib/db";

/** The most bugs someone has found in one round. */
export async function bestRound(userId: string): Promise<number> {
  const round = await db.speedRound.findFirst({ where: { userId }, orderBy: { best: "desc" }, select: { best: true } });
  return round?.best ?? 0;
}

/** This week's best rounds. Only people who chose to have a public profile are named. */
export async function getBoard(userId: string) {
  const week = weekNumber(new Date());
  const [mine, allTime, top, players] = await Promise.all([
    db.speedRound.findUnique({ where: { id: `${week}:${userId}` }, select: { best: true } }),
    bestRound(userId),
    db.speedRound.findMany({
      where: { week, best: { gt: 0 }, user: { profile: { isNot: null } } },
      orderBy: [{ best: "desc" }, { bestAt: "asc" }],
      take: 10,
      select: { userId: true, best: true, user: { select: { name: true, image: true, profile: { select: { id: true } } } } },
    }),
    db.speedRound.count({ where: { week, best: { gt: 0 } } }),
  ]);
  const best = mine?.best ?? 0;
  const ahead = best > 0 ? await db.speedRound.count({ where: { week, best: { gt: best } } }) : 0;

  return {
    best: allTime,
    thisWeek: best,
    place: best > 0 ? ahead + 1 : null,
    players,
    top: top.map(({ userId: id, best, user }) => ({
      isMe: id === userId,
      best,
      name: user.name ?? user.profile!.id,
      image: user.image,
      profile: user.profile!.id,
    })),
  };
}
