import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

const KEYWORDS =
  "async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|false|finally|for|from|function|get|if|import|in|instanceof|let|new|null|of|return|set|static|super|switch|this|throw|true|try|typeof|undefined|while|yield";
const TOKENS = new RegExp(
  [
    String.raw`(?<comment>//.*|/\*.*|^\s*\*.*)`,
    String.raw`(?<string>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\`(?:\\.|[^\`\\])*\`)`,
    String.raw`(?<number>\b\d[\d_.]*\b)`,
    String.raw`(?<keyword>(?<![.#\w])(?:${KEYWORDS})\b)`,
  ].join("|"),
  "g",
);

/**
 * One line of JavaScript in colour. Monaco does this properly, but is far too heavy for
 * a few lines. ponytail: reads line by line, so text that spans lines keeps the plain colour.
 */
export function Code({ children: line }: { children: string }) {
  const parts: React.ReactNode[] = [];
  let end = 0;
  for (const match of line.matchAll(TOKENS)) {
    const [kind] = Object.entries(match.groups!).find(([, text]) => text !== undefined)!;
    parts.push(line.slice(end, match.index), <span key={match.index} className={`code-${kind}`}>{match[0]}</span>);
    end = match.index + match[0].length;
  }
  return [...parts, line.slice(end)];
}

interface CodeLinesProps {
  code: string[];
  label: string;
  /** The number of the first line. */
  firstLine?: number;
  onPick: (line: number) => void;
  /** Lines already tried. Numbered like the code. */
  wrong?: number[];
  /** The line with the bug, once it is known, and how it should read. */
  bug?: { line: number; fixed?: string };
  disabled?: boolean;
}

/** Code where every line is a button, for picking the one with the bug. */
export function CodeLines({ code, label, firstLine = 1, onPick, wrong = [], bug, disabled }: CodeLinesProps) {
  return (
    <ol className="py-2 font-mono text-[13px]" aria-label={label}>
      {code.map((text, i) => {
        const line = firstLine + i;
        const isBug = line === bug?.line;
        const isWrong = wrong.includes(line);
        return (
          <li key={line}>
            <button
              type="button"
              disabled={disabled || bug !== undefined}
              onClick={() => onPick(line)}
              className={cn(
                "flex w-full items-start gap-3 px-3 py-1 text-left sm:py-0.5 enabled:hover:bg-muted enabled:active:bg-muted sm:px-4",
                isBug && "bg-brand/15",
              )}
            >
              <span className="w-5 shrink-0 text-right text-muted-foreground select-none">{line}</span>
              <span
                className={cn(
                  "min-w-0 flex-1 break-words whitespace-pre-wrap",
                  isBug && bug?.fixed !== undefined && "line-through decoration-brand-ink",
                  isWrong && "opacity-45",
                )}
              >
                <Code>{text}</Code>
              </span>
              {isWrong && <X className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-label="Not this line" />}
              {isBug && bug?.fixed === undefined && <Check className="mt-0.5 size-4 shrink-0" aria-label="The bug" />}
            </button>
            {isBug && bug?.fixed !== undefined && (
              <p className="flex items-start gap-3 bg-pass/15 px-3 py-1 sm:px-4">
                <span className="w-5 shrink-0 text-right font-bold text-pass select-none">+</span>
                <span className="min-w-0 break-words whitespace-pre-wrap">
                  <Code>{bug.fixed}</Code>
                </span>
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
