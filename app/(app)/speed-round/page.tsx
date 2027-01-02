import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { requirePageUser } from "@/features/auth/require-user";
import { getBoard } from "@/features/speed-round/board";
import { SpeedRound } from "@/features/speed-round/components/speed-round";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Speed round" };

export default async function SpeedRoundPage() {
  const user = await requirePageUser();
  const { best, thisWeek, place, players, top } = await getBoard(user.id);

  return (
    <SpeedRound best={best}>
      <section className="mt-10">
        <h2 className="text-xl font-bold tracking-tight">This week</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {place
            ? `Your best is ${thisWeek}${players > 1 ? `, which puts you ${ordinal(place)} of ${players}` : ""}. `
            : "You haven't played this week. "}
          The server checks every guess and keeps the time. The list starts again on Monday.
        </p>

        {top.length > 0 && (
          <ol className="mt-5 divide-y overflow-hidden rounded-xl border bg-card">
            {top.map(({ name, image, profile, best, isMe }, i) => (
              <li key={profile} className={cn("relative flex items-center gap-4 px-4 py-3 sm:px-5", isMe && "bg-muted/60")}>
                <span className="w-6 text-right text-lg font-bold tabular-nums">{i + 1}</span>
                <Avatar className="size-8">
                  <AvatarImage src={image ?? undefined} alt="" />
                  <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <Link href={`/u/${profile}`} className="min-w-0 flex-1 truncate font-semibold after:absolute after:inset-0">
                  {name}
                  {isMe && <span className="font-normal text-muted-foreground"> (you)</span>}
                </Link>
                <span className="font-bold tabular-nums">{best}</span>
              </li>
            ))}
          </ol>
        )}
        {!top.some(({ isMe }) => isMe) && (
          <p className="mt-4 text-sm text-muted-foreground">
            Only people with a public profile are named here. You can turn yours on in{" "}
            <Link href="/dashboard/settings" className="underline underline-offset-4">
              Settings
            </Link>
            .
          </p>
        )}
      </section>
    </SpeedRound>
  );
}

function ordinal(n: number): string {
  const ending = { one: "st", two: "nd", few: "rd", other: "th", zero: "th", many: "th" };
  return n + ending[new Intl.PluralRules("en", { type: "ordinal" }).select(n)];
}
