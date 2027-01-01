import { Badge } from "@/components/ui/badge";
import type { Challenge } from "../types";

const colors: Record<Challenge["difficulty"], string> = {
  Easy: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  Medium: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  Hard: "bg-red-500/15 text-red-700 dark:text-red-400",
};

export function DifficultyBadge({ difficulty }: Pick<Challenge, "difficulty">) {
  return <Badge className={colors[difficulty]}>{difficulty}</Badge>;
}
