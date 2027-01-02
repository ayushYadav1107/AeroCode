import Link from "next/link";
import { SKILLS } from "../../skills";
import type { Stats } from "../../libs/stats";

/** Bugs fixed per kind, and how often the first guess was right. */
export function SkillBars({ skills }: Pick<Stats, "skills">) {
  const most = Math.max(1, ...skills.map(({ solved }) => solved));

  return (
    <table className="w-full text-sm">
      <thead className="text-xs text-muted-foreground">
        <tr>
          <th className="pb-2 text-left font-normal">Kind of bug</th>
          <th className="pb-2 pl-3 text-left font-normal">Fixed</th>
          <th className="pb-2 pl-3 text-right font-normal whitespace-nowrap">First guess right</th>
        </tr>
      </thead>
      <tbody>
        {skills.map(({ skill, solved, pinned, firstGuess }) => (
          <tr key={skill} title={`${firstGuess} of ${pinned} pinned on the first guess`}>
            <th scope="row" className="py-1.5 text-left font-medium whitespace-nowrap">
              <Link href={`/guide/${skill}`} className="underline-offset-4 hover:underline">
                {SKILLS[skill].label}
              </Link>
            </th>
            <td className="w-full py-1.5 pl-3">
              <span className="flex items-center gap-2">
                <span
                  className="h-2.5 rounded-sm bg-pass"
                  style={{ width: `${(solved / most) * 80}%`, minWidth: solved ? 4 : 0 }}
                />
                <span className="text-muted-foreground tabular-nums">{solved}</span>
              </span>
            </td>
            <td className="py-1.5 pl-3 text-right text-muted-foreground tabular-nums">
              {pinned ? `${Math.round((firstGuess / pinned) * 100)}%` : "–"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
