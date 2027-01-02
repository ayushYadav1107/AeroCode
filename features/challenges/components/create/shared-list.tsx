"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Copy, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteShared } from "../../actions";
import { formatTime, plural } from "../../format";
import type { LoggedEvent } from "../../types";

export interface SharedItem {
  id: string;
  slug: string;
  title: string;
  results: {
    id: string;
    name: string;
    seconds: number;
    runs: number;
    hints: number | null;
    pins: number | null;
    isFixed: boolean;
    events: LoggedEvent[];
  }[];
}

/** Challenges someone made, with how each person got on. */
export function SharedList({ items }: { items: SharedItem[] }) {
  const [removed, setRemoved] = useState<string[]>([]);

  const remove = async ({ id, title }: SharedItem) => {
    if (!window.confirm(`Delete "${title}"? The link stops working for everyone.`)) return;
    setRemoved((ids) => [...ids, id]);
    try {
      await deleteShared(id);
    } catch (error) {
      console.error(error);
      setRemoved((ids) => ids.filter((other) => other !== id));
      toast.error("Could not delete it. Try again.");
    }
  };

  return (
    <ul className="divide-y rounded-xl border">
      {items
        .filter(({ id }) => !removed.includes(id))
        .map((item) => (
          <li key={item.id}>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
                <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {item.results.filter((result) => result.isFixed).length} of {item.results.length} fixed it
                </span>
              </summary>
              <div className="px-4 pb-4 sm:pl-11">
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/challenges/${item.slug}`}>Open</Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      navigator.clipboard.writeText(`${window.location.origin}/challenges/${item.slug}`).then(
                        () => toast.success("Link copied"),
                        () => toast.error("Could not copy the link"),
                      )
                    }
                  >
                    <Copy />
                    Copy link
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => void remove(item)}>
                    <Trash2 />
                    Delete
                  </Button>
                </div>

                {item.results.length === 0 ? (
                  <p className="mt-4 text-sm text-muted-foreground">Nobody has opened it yet.</p>
                ) : (
                  <ul className="mt-4 space-y-4">
                    {item.results.map((result) => (
                      <li key={result.id} className="text-sm">
                        <p>
                          <strong className="font-semibold">{result.name}</strong>{" "}
                          {result.isFixed ? `fixed it in ${formatTime(result.seconds)}` : `is ${formatTime(result.seconds)} in`}
                          {result.isFixed &&
                            `, with ${plural(result.hints ?? 0, "hint")} and ${
                              result.pins === null ? "without pinning the line" : `${plural(result.pins, "guess", "guesses")} at the line`
                            }`}
                          , after {plural(result.runs, "test run")}.
                        </p>
                        <Timeline events={result.events} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>
          </li>
        ))}
    </ul>
  );
}

const WORDS: Record<LoggedEvent["type"], string> = {
  run: "ran",
  hint: "hint",
  pin: "pinned",
  edit: "edited",
  replay: "stepped through",
  coach: "asked the coach",
  fixed: "fixed",
};

function Timeline({ events }: { events: LoggedEvent[] }) {
  if (events.length === 0) return null;
  return (
    <ol className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {events.map((event, i) => (
        <li key={i}>
          <span className="tabular-nums">{formatTime(event.at)}</span> {WORDS[event.type]} {event.note}
        </li>
      ))}
    </ol>
  );
}
