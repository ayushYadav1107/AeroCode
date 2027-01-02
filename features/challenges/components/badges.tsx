import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { SKILLS, type Skill } from "../skills";
import type { Difficulty } from "../types";

const BARS: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };

/** One to three bars, so the level doesn't depend on telling colours apart. */
export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
      <span className="flex items-end gap-0.5" aria-hidden>
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={cn("w-1 rounded-full bg-border", bar <= BARS[difficulty] && "bg-foreground")}
            style={{ height: 4 + bar * 3 }}
          />
        ))}
      </span>
      {difficulty}
    </span>
  );
}

export function SkillBadge({ skill }: { skill: Skill }) {
  return <Badge variant="secondary">{SKILLS[skill].label}</Badge>;
}
