import { parse, type AnyNode } from "acorn";

const BLOCKS = [
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
  "ClassDeclaration",
  "MethodDefinition",
];

/**
 * The part of a file to show: the smallest function or class around a line, as long
 * as it isn't so small that it gives the bug away. First and last line, from 1.
 */
export function excerptAround(source: string, line: number, enough = 8): [first: number, last: number] {
  const lines = source.split("\n");
  let best: [number, number] = [1, lines.length - (lines.at(-1) === "" ? 1 : 0)];

  const visit = (node: AnyNode) => {
    const [first, last] = [node.loc!.start.line, node.loc!.end.line];
    if (line < first || line > last) return;
    const length = last - first + 1;
    if (BLOCKS.includes(node.type) && length >= enough && length < best[1] - best[0] + 1) best = [first, last];
    for (const value of Object.values(node).flat()) {
      if (typeof value?.type === "string") visit(value);
    }
  };
  visit(parse(source, { ecmaVersion: "latest", sourceType: "module", locations: true }) as AnyNode);

  // A comment right above explains what the code is meant to do.
  while (best[0] > 1 && /^\s*(\/\/|\/?\*)/.test(lines[best[0] - 2])) best[0] -= 1;
  return best;
}
