import { parse, type AnyNode, type Node } from "acorn";
import type { Skill } from "../skills";

/** One small change that could break a file. `line` counts from 1 in the broken file. */
export interface PlantedBug {
  id: number;
  rule: keyof typeof RULES;
  start: number;
  end: number;
  replacement: string;
  line: number;
  /** The function or method it is in, if any. */
  inside?: string;
}

type Edit = Pick<PlantedBug, "start" | "end" | "replacement">;
interface Context {
  node: AnyNode;
  parent?: AnyNode;
  source: string;
  text: (node: Node) => string;
}

interface Rule {
  skill: Skill;
  hint: string;
  lesson: string;
  plant: (context: Context) => Edit | undefined;
}

const COMPARE: Record<string, string> = { "<": "<=", "<=": "<", ">": ">=", ">=": ">" };
const MATH: Record<string, string> = {
  floor: "round",
  ceil: "floor",
  round: "floor",
  min: "max",
  max: "min",
};

/** Swaps the operator between two operands, leaving the spacing alone. */
function swapOperator(
  node: { left: Node; right: Node; operator: string },
  source: string,
  operator: string,
): Edit {
  const start = source.indexOf(node.operator, node.left.end);
  return { start, end: start + node.operator.length, replacement: operator };
}

const isNumber = (node: Node, value?: number) =>
  node.type === "Literal" &&
  typeof (node as { value?: unknown }).value === "number" &&
  (value === undefined || (node as { value?: unknown }).value === value);

// Each rule copies a mistake people really make. The lesson is shown after the fix.
export const RULES = {
  compare: {
    skill: "boundary",
    hint: "Look at a comparison. Which side does the exact boundary value belong on?",
    lesson: "Comparisons go wrong at the exact boundary, so that is the value to test first.",
    plant: ({ node, source }) =>
      node.type === "BinaryExpression" && COMPARE[node.operator]
        ? swapOperator(node, source, COMPARE[node.operator])
        : undefined,
  },
  offByOne: {
    skill: "boundary",
    hint: "A position or a length is out by one.",
    lesson: "When only the first or last item is wrong, suspect a missing `+ 1` or `- 1`.",
    plant: ({ node, text }) =>
      node.type === "BinaryExpression" &&
      (node.operator === "+" || node.operator === "-") &&
      isNumber(node.right, 1)
        ? { start: node.start, end: node.end, replacement: text(node.left) }
        : undefined,
  },
  andOr: {
    skill: "logic",
    hint: "Two conditions are joined the wrong way. Should both be true, or is one enough?",
    lesson: "Read a combined condition out loud with real values. And/or mix-ups look right at a glance.",
    plant: ({ node, source }) => {
      if (node.type !== "LogicalExpression") return;
      if (node.operator === "&&") return swapOperator(node, source, "||");
      if (node.operator === "||") return swapOperator(node, source, "&&");
      // 0 and "" are real values, and || throws them away.
      return swapOperator(node, source, "||");
    },
  },
  lostNot: {
    skill: "logic",
    hint: "One check has its meaning reversed.",
    lesson: "If code does the right thing in exactly the wrong cases, look for a flipped check.",
    plant: ({ node, text }) =>
      node.type === "UnaryExpression" && node.operator === "!"
        ? { start: node.start, end: node.end, replacement: text(node.argument) }
        : undefined,
  },
  lostGuard: {
    skill: "logic",
    hint: "A special case is no longer handled. Which input used to be dealt with early?",
    lesson: "Missing code is harder to spot than wrong code. Ask which cases the function never mentions.",
    plant: ({ node, source }) => {
      if (node.type !== "IfStatement" || node.alternate) return;
      const body = node.consequent.type === "BlockStatement" ? node.consequent.body : [node.consequent];
      const leaves = ["ReturnStatement", "ThrowStatement", "ContinueStatement", "BreakStatement"];
      return body.length === 1 && leaves.includes(body[0].type)
        ? removeLines(node, source)
        : undefined;
    },
  },
  lostAwait: {
    skill: "async",
    hint: "Something carries on before the work it depends on has finished.",
    lesson: "Without `await` you get a promise, not its result, and errors no longer reach your `catch`.",
    plant: ({ node, text }) =>
      node.type === "AwaitExpression"
        ? { start: node.start, end: node.end, replacement: text(node.argument) }
        : undefined,
  },
  lostCopy: {
    skill: "state",
    hint: "Two parts of the code are sharing the same object or array.",
    lesson: "Assigning an array or object shares it. If one side changes it, both sides see the change.",
    plant: ({ node, text }) => {
      const items =
        node.type === "ArrayExpression"
          ? node.elements
          : node.type === "ObjectExpression"
            ? node.properties
            : [];
      const [only] = items;
      return items.length === 1 && only?.type === "SpreadElement"
        ? { start: node.start, end: node.end, replacement: text(only.argument) }
        : undefined;
    },
  },
  lostStep: {
    skill: "state",
    hint: "A step is missing. Follow each value from where it is set to where it should be reset.",
    lesson: "When a counter, timer or entry is never put back, things work at first and fail later.",
    plant: ({ node, source }) => {
      if (node.type !== "ExpressionStatement") return;
      const { type } = node.expression;
      return type === "AssignmentExpression" || type === "UpdateExpression" || type === "CallExpression"
        ? removeLines(node, source)
        : undefined;
    },
  },
  swappedOrder: {
    skill: "data",
    hint: "Two values are being used the wrong way round.",
    lesson: "Subtraction and argument order don't complain when swapped. Check a case where the two differ.",
    plant: ({ node, text }) => {
      const pair =
        node.type === "BinaryExpression" && node.operator === "-"
          ? [node.left, node.right]
          : node.type === "CallExpression" && node.arguments.length === 2
            ? node.arguments
            : undefined;
      if (!pair || !pair.every((side) => side.type === "Identifier" || side.type === "MemberExpression")) return;
      const [left, right] = pair;
      const between = { start: left.end, end: right.start } as Node;
      return {
        start: left.start,
        end: right.end,
        replacement: text(right) + text(between) + text(left),
      };
    },
  },
  wrongMath: {
    skill: "time",
    hint: "A calculation uses nearly the right operation.",
    lesson: "Work one failing example by hand, then compare each step with what the code does.",
    plant: ({ node, parent, source }) => {
      if (node.type === "BinaryExpression" && !isNumber(node.right, 1)) {
        const swap = { "*": "/", "/": "*", "%": "/" }[node.operator as string];
        return swap ? swapOperator(node, source, swap) : undefined;
      }
      if (
        node.type === "MemberExpression" &&
        parent?.type === "CallExpression" &&
        node.object.type === "Identifier" &&
        node.object.name === "Math" &&
        node.property.type === "Identifier" &&
        MATH[node.property.name]
      ) {
        const { start, end, name } = node.property;
        return { start, end, replacement: MATH[name] };
      }
    },
  },
} satisfies Record<string, Rule>;

/** Takes the line break too, so an empty line doesn't give the bug away. */
function removeLines(node: Node, source: string): Edit {
  const lineStart = source.lastIndexOf("\n", node.start - 1) + 1;
  const nextLine = source.indexOf("\n", node.end) + 1 || source.length;
  const alone = !source.slice(lineStart, node.start).trim() && !source.slice(node.end, nextLine).trim();
  return alone
    ? { start: lineStart, end: nextLine, replacement: "" }
    : { start: node.start, end: node.end, replacement: "" };
}

function functionName(node: AnyNode, parent?: AnyNode): string | undefined {
  if (node.type === "FunctionDeclaration") return node.id?.name;
  if (node.type !== "FunctionExpression" && node.type !== "ArrowFunctionExpression") return;
  if (parent?.type === "MethodDefinition" || parent?.type === "Property") {
    return parent.key.type === "Identifier" || parent.key.type === "PrivateIdentifier"
      ? parent.key.name
      : undefined;
  }
  if (parent?.type === "VariableDeclarator" && parent.id.type === "Identifier") return parent.id.name;
}

const LOOPS = ["ForStatement", "ForInStatement", "ForOfStatement", "WhileStatement", "DoWhileStatement"];

/** The message of the error that guarded code throws instead of looping forever. */
export const ENDLESS = "A loop in your code never ends";

/** Makes every loop give up after a million rounds. Lines stay where they are. */
export function guardLoops(source: string): string {
  const inserts: [position: number, text: string][] = [];
  const check = `if (++globalThis.__rounds > 1e6) throw new Error("${ENDLESS}");`;

  const visit = (node: AnyNode) => {
    if (LOOPS.includes(node.type)) {
      const { body } = node as { body: Node } & AnyNode;
      if (body.type === "BlockStatement") inserts.push([body.start + 1, check]);
      else inserts.push([body.start, `{${check}`], [body.end, "}"]);
    }
    for (const value of Object.values(node).flat()) {
      if (typeof value?.type === "string") visit(value);
    }
  };
  visit(parse(source, { ecmaVersion: "latest", sourceType: "module" }) as AnyNode);

  let guarded = source;
  for (const [position, text] of inserts.sort(([a], [b]) => b - a)) {
    guarded = guarded.slice(0, position) + text + guarded.slice(position);
  }
  return `globalThis.__rounds ??= 0;${guarded}`;
}

/**
 * Every bug the rules can plant in an ES module, in source order. The ids only
 * depend on the source, so a file and an id always give the same bug.
 * Whether a bug matters is for the tests to say: run them with it planted.
 */
export function findBugs(source: string): PlantedBug[] {
  const program = parse(source, { ecmaVersion: "latest", sourceType: "module" });
  const text = (node: Node) => source.slice(node.start, node.end);
  const bugs: PlantedBug[] = [];

  const visit = (node: AnyNode, parent?: AnyNode, inside?: string) => {
    const name = functionName(node, parent) ?? inside;

    for (const [rule, { plant }] of Object.entries(RULES) as [PlantedBug["rule"], Rule][]) {
      const edit = plant({ node, parent, source, text });
      if (!edit) continue;
      const line = source.slice(0, edit.start).split("\n").length;
      bugs.push({ id: bugs.length, rule, line, inside: name, ...edit });
    }

    for (const value of Object.values(node).flat()) {
      if (typeof value?.type === "string") visit(value, node, name);
    }
  };

  visit(program as AnyNode);
  return bugs;
}

export function plantBug(source: string, bug: PlantedBug): string {
  return source.slice(0, bug.start) + bug.replacement + source.slice(bug.end);
}
