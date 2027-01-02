import { db } from "@/lib/db";

// Kept in the database because serverless functions don't share memory.
const LIMITS = {
  ai: { max: 30, seconds: 10 * 60 },
  suggest: { max: 100, seconds: 10 * 60 },
  import: { max: 15, seconds: 60 * 60 },
  share: { max: 20, seconds: 60 * 60 },
};

export const TOO_MANY = "You've done that a lot in a short time. Wait a few minutes and try again.";

/** Counts one use and says whether the person is still under the limit. */
export async function withinLimit(action: keyof typeof LIMITS, userId: string): Promise<boolean> {
  const { max, seconds } = LIMITS[action];
  const id = `${action}:${userId}`;
  const now = new Date();
  const resetAt = new Date(now.getTime() + seconds * 1000);

  const restarted = await db.rateLimit.updateMany({
    where: { id, resetAt: { lte: now } },
    data: { count: 1, resetAt },
  });
  if (restarted.count > 0) return true;

  try {
    const { count } = await db.rateLimit.upsert({
      where: { id },
      create: { id, count: 1, resetAt },
      update: { count: { increment: 1 } },
    });
    return count <= max;
  } catch (error) {
    // Two first uses at the same moment: the other one created the row.
    if ((error as { code?: string }).code === "P2002") return true;
    throw error;
  }
}
