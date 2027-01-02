import { db } from "@/lib/db";
import { readChallenge } from "./load";
import { dailySlug } from "./practice";
import type { Solved } from "./stats";

/** What the daily card needs. */
export async function getDaily(solved: Solved[]) {
  const slug = dailySlug();
  const [found, fixedBy] = await Promise.all([
    readChallenge(slug),
    db.attempt.count({ where: { slug, solvedAt: { not: null } } }),
  ]);
  const { title, summary, skill, difficulty } = found!.challenge;
  return {
    challenge: { slug, title, summary, skill, difficulty },
    solved: solved.find((item) => item.slug === slug),
    fixedBy,
  };
}
