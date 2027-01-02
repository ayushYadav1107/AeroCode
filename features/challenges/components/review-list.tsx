"use client";

import { useState, useTransition } from "react";
import { Loader2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startReview } from "../actions";
import { SKILLS, type Skill } from "../skills";

interface ReviewListProps {
  due: { slug: string; title: string; skill: string }[];
}

const SHOWN = 3;

/** Bugs that took a hint or a wrong guess, back after a few days. */
export function ReviewList({ due }: ReviewListProps) {
  const [opening, setOpening] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <section className="rounded-2xl border bg-card p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
        <Undo2 className="size-5 text-brand-ink" />
        {due.length === 1 ? "One bug is back" : `${due.length} bugs are back`}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        These got past you before. Find one cleanly and it stays away for longer each time.
      </p>
      <ul className="mt-3 divide-y">
        {due.slice(0, SHOWN).map(({ slug, title, skill }) => (
          <li key={slug} className="flex items-center gap-4 py-3 last:pb-0">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{title}</p>
              <p className="text-sm text-muted-foreground">{SKILLS[skill as Skill].label}</p>
            </div>
            <Button
              variant="outline"
              disabled={isPending}
              aria-label={`Try ${title} again`}
              onClick={() => {
                setOpening(slug);
                startTransition(() => startReview(slug));
              }}
            >
              {isPending && opening === slug && <Loader2 className="animate-spin" />}
              Try again
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
