import { cn } from "@/lib/utils";
import type { Stats } from "../../libs/stats";

// One hue, stronger for more.
const SHADES = ["bg-muted", "bg-pass/35", "bg-pass/65", "bg-pass"];
const shade = (count: number) => SHADES[Math.min(count, SHADES.length - 1)];

const longDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const monthName = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });

/** Bugs fixed per day. Each column is a week that starts on Monday. */
export function ActivityGrid({ activity }: Pick<Stats, "activity">) {
  const weeks = Array.from({ length: Math.ceil(activity.length / 7) }, (_, i) => activity.slice(i * 7, i * 7 + 7));
  const total = activity.reduce((sum, { count }) => sum + count, 0);

  return (
    <figure>
      <div
        role="img"
        aria-label={`${total} bugs fixed in the last ${weeks.length} weeks`}
        className="flex max-w-md gap-1"
      >
        {weeks.map((week, i) => {
          const month = monthName.format(new Date(week[0].day));
          const isNewMonth = i === 0 || month !== monthName.format(new Date(weeks[i - 1][0].day));
          return (
            <div key={week[0].day} className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="h-4 text-[11px] whitespace-nowrap text-muted-foreground">
                {/* Too close to the edge to fit */}
                {isNewMonth && i < weeks.length - 1 && !(i === 0 && weeks[1] && monthName.format(new Date(weeks[1][0].day)) !== month) ? month : ""}
              </span>
              {week.map(({ day, count }) => (
                <span
                  key={day}
                  title={`${longDate.format(new Date(day))}: ${count} fixed`}
                  className={cn("aspect-square rounded-[3px]", shade(count))}
                />
              ))}
            </div>
          );
        })}
      </div>
      <figcaption className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
        Fixed in a day: 0
        {SHADES.map((color) => (
          <span key={color} className={cn("size-3 rounded-[3px]", color)} />
        ))}
        3 or more
      </figcaption>
    </figure>
  );
}
