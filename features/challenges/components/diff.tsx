import { Code } from "@/components/code-lines";
import { cn } from "@/lib/utils";
import { diffLines } from "../libs/diff-lines";

const SIGN = { same: " ", removed: "-", added: "+" };

/** What changed between two versions of a file, with two lines around each change. */
export function Diff({ before, after, label }: { before: string; after: string; label: string }) {
  const lines = diffLines(before, after);
  const near = lines.map((_, i) => lines.slice(Math.max(0, i - 2), i + 3).some(({ type }) => type !== "same"));

  return (
    <figure className="overflow-hidden rounded-lg border">
      <figcaption className="border-b bg-muted/50 px-3 py-1.5 font-mono text-xs text-muted-foreground">{label}</figcaption>
      <pre className="overflow-x-auto py-1.5 font-mono text-xs leading-relaxed">
        {lines.map(({ type, text, before, after }, i) => {
          if (!near[i]) return null;
          // A gap between two changes, but not above the first one.
          const isNewPart = !near[i - 1] && near.indexOf(true) < i;
          return (
            <div key={i} className={cn(isNewPart && "mt-1.5 border-t pt-1.5")}>
              <div
                className={cn(
                  "w-max min-w-full px-3",
                  type === "removed" && "bg-brand/15",
                  type === "added" && "bg-pass/15",
                )}
              >
                <span className="mr-3 inline-block w-6 text-right text-foreground/70 select-none">{after ?? before}</span>
                <span className="font-bold">{SIGN[type]}</span> <Code>{text}</Code>
              </div>
            </div>
          );
        })}
      </pre>
    </figure>
  );
}
