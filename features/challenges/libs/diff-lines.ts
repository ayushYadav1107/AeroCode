export interface DiffLine {
  type: "same" | "removed" | "added";
  text: string;
  /** Line numbers counting from 1. Missing where the line doesn't exist. */
  before?: number;
  after?: number;
}

/** Compares two files line by line. Fine for the small files used here: it takes n x m steps. */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.split("\n");
  const b = after.split("\n");

  // common[i][j] is the most lines a from i and b from j have in common.
  const common = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      lines.push({ type: "same", text: a[i], before: ++i, after: ++j });
    } else if (j >= b.length || (i < a.length && common[i + 1][j] >= common[i][j + 1])) {
      lines.push({ type: "removed", text: a[i], before: ++i });
    } else {
      lines.push({ type: "added", text: b[j], after: ++j });
    }
  }
  return lines;
}

/** Where a line of the edited file was before the edits. New lines count as the one above them. */
export function originalLine(original: string, edited: string, line: number): number {
  let last = 1;
  for (const { before, after } of diffLines(original, edited)) {
    if (before) last = before;
    if (after === line) return last;
  }
  return last;
}

/** One line of slack, because a missing line could go above or below. */
export const isBugLine = ([first, last]: [number, number], line: number) => line >= first - 1 && line <= last + 1;

/** First and last changed line, counting from 1 in `broken`. */
export function changedLines(broken: string, fixed: string): [number, number] {
  let last = 1;
  const changed: number[] = [];
  for (const { type, before } of diffLines(broken, fixed)) {
    if (before) last = before;
    if (type !== "same") changed.push(last);
  }
  return [changed[0] ?? 1, changed.at(-1) ?? 1];
}
