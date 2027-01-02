import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requirePageUser } from "@/features/auth/require-user";
import { Creator } from "@/features/challenges/components/create/creator";
import { SharedList } from "@/features/challenges/components/create/shared-list";
import { getResults, sharedSlug } from "@/features/challenges/libs/store";
import type { LoggedEvent } from "@/features/challenges/types";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Make your own" };

export default async function CreatePage() {
  const user = await requirePageUser();
  const mine = await db.sharedChallenge.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true },
  });
  const results = await getResults(mine.map(({ id }) => sharedSlug(id)));

  const items = mine.map(({ id, title }) => {
    const slug = sharedSlug(id);
    return {
      id,
      slug,
      title,
      results: results
        // Your own test run isn't a result.
        .filter((row) => row.slug === slug && row.userId !== user.id)
        .map((row) => ({
          id: row.id,
          name: row.user.name ?? "Someone",
          seconds: row.solvedSeconds ?? row.seconds,
          runs: row.runs,
          hints: row.solvedHints,
          pins: row.solvedPins,
          isFixed: row.solvedAt !== null,
          events: row.events as unknown as LoggedEvent[],
        })),
    };
  });

  return (
    <>
      <PageHeader title="Make your own">
        Turn your own code into a challenge and send the link to a friend, your team or someone you&apos;re
        interviewing. You&apos;ll see how each person found the bug, step by step.
      </PageHeader>

      <Creator />

      {items.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-xl font-bold tracking-tight">Challenges you&apos;ve made</h2>
          <SharedList items={items} />
        </section>
      )}
    </>
  );
}
