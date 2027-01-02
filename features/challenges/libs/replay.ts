// Records what a test did, line by line, so people can step through it in both directions.
//
// There is no debugger to attach to inside a browser tab, so the code records itself:
// before each statement goes a call that notes the line and the value of every variable
// in scope. Nothing moves to another line, so errors still point at the right place.
import { parse, type AnyNode, type Node } from "acorn";
import { ENDLESS } from "./plant-bug";

export const RECORDER_FILE = "recorder.mjs";
export const REPLAY_FILE = "replay.json";

/** Enough for any test here. A longer one is shown up to this point. */
export const MAX_STEPS = 2_000;

export interface Call {
  name: string;
  file: string;
  /** Index of the call this one was made from. */
  parent: number | null;
}

export interface Step {
  call: number;
  line: number;
  /** "line": about to run it. The others say how the call ended. */
  type: "line" | "return" | "throw";
  /** What was returned or thrown. */
  value?: string;
  vars: Record<string, string>;
}

export interface Replay {
  calls: Call[];
  steps: Step[];
  /** The test did more than fits in MAX_STEPS. */
  cut: boolean;
}

type Names = Record<string, string>;

/** The variables that `const { a, b: [c] } = ...` and friends create. */
function boundNames(pattern: AnyNode | null): string[] {
  switch (pattern?.type) {
    case "Identifier":
      return [pattern.name];
    case "ObjectPattern":
      return pattern.properties.flatMap((item) => boundNames(item.type === "Property" ? item.value : item));
    case "ArrayPattern":
      return pattern.elements.flatMap((item) => boundNames(item));
    case "AssignmentPattern":
      return boundNames(pattern.left);
    case "RestElement":
      return boundNames(pattern.argument);
    default:
      return [];
  }
}

const SILENT = ["FunctionDeclaration", "BlockStatement", "TryStatement", "EmptyStatement"];
const FUNCTIONS = ["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"];

/** Variables declared directly in a block. Functions and classes are left out: they don't change. */
function declaredIn(statements: AnyNode[]): Names {
  const names: Names = {};
  for (const statement of statements) {
    const node = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
    if (node?.type !== "VariableDeclaration") continue;
    for (const { id, init } of node.declarations) {
      if (init && (FUNCTIONS.includes(init.type) || init.type === "ClassExpression")) continue;
      for (const name of boundNames(id)) names[name] = name;
    }
  }
  return names;
}

interface Scope {
  names: Names;
  /** Only inside a function. Top-level code isn't recorded. */
  inCall: boolean;
}

/** Adds the recording calls to a module. Throws a SyntaxError if it can't be read. */
export function addRecording(source: string, file: string): string {
  const program = parse(source, { ecmaVersion: "latest", sourceType: "module", locations: true });
  const fileName = JSON.stringify(file);

  // Each value is behind its own function, because reading a `const` too early throws.
  const reads = ({ names }: Scope) =>
    `{${Object.entries(names).map(([label, code]) => `${JSON.stringify(label)}:()=>${code}`)}}`;
  const mark = (line: number, scope: Scope) => `__rec.line(__call,${line},${reads(scope)})`;
  // The closest variables first, which is also the order they are shown in.
  const withNames = (scope: Scope, names: Names): Scope => ({ ...scope, names: { ...names, ...scope.names } });

  /** The source of a node, with everything inside it already changed. */
  const rewrite = (node: AnyNode, scope: Scope, change: (child: AnyNode, scope: Scope) => string): string => {
    const children = Object.values(node)
      .flat()
      .filter((value): value is AnyNode => typeof value?.type === "string")
      .sort((a, b) => a.start - b.start);

    let text = "";
    let position = node.start;
    for (const child of children) {
      // `{ a }` lists the same identifier as both key and value.
      if (child.start < position) continue;
      text += source.slice(position, child.start) + change(child, scope);
      position = child.end;
    }
    return text + source.slice(position, node.end);
  };

  const lineOf = (node: Node) => node.loc!.start.line;

  /** One statement, with a note in front of it unless it does nothing by itself. */
  const step = (node: AnyNode, scope: Scope): string => {
    const text = visit(node, scope);
    return scope.inCall && !SILENT.includes(node.type) ? `${mark(lineOf(node), scope)};${text}` : text;
  };

  /** The body of an `if` or a loop, which may not have braces yet. `first` goes at the start. */
  const body = (node: AnyNode, scope: Scope, first = ""): string => {
    if (!scope.inCall) return visit(node, scope);
    if (node.type !== "BlockStatement") return `{${first}${step(node, scope)}}`;
    return `{${first}${visit(node, scope).slice(1)}`;
  };

  const returned = (value: AnyNode, line: number, scope: Scope) =>
    `__rec.returned(__call,${line},(${visit(value, scope)}),${reads(scope)})`;

  const functionBody = (node: AnyNode & { body: AnyNode }, name: string, scope: Scope): string => {
    const start = `{const __call=__rec.enter(${JSON.stringify(name)},${fileName});try{`;
    const end = `}catch(__error){throw __rec.threw(__call,__error)}finally{__rec.exit(__call)}}`;
    if (node.body.type === "BlockStatement") {
      return start + visit(node.body, scope).slice(1, -1) + end;
    }
    // Without the first note, calls made by the expression would come before the line that makes them.
    const makesCalls = source.slice(node.body.start, node.body.end).includes("(");
    const first = makesCalls ? `${mark(lineOf(node.body), scope)};` : "";
    return `${start}${first}return ${returned(node.body, lineOf(node.body), scope)};${end}`;
  };

  const visitFunction = (node: AnyNode, name: string, scope: Scope, thisNames: Names = {}): string => {
    const fn = node as AnyNode & { params: AnyNode[]; body: AnyNode };
    const params = Object.fromEntries(fn.params.flatMap(boundNames).map((param) => [param, param]));
    const isArrow = node.type === "ArrowFunctionExpression";
    // Arrow functions see the `this` of the function around them. Others have their own.
    const outer = isArrow
      ? scope.names
      : Object.fromEntries(Object.entries(scope.names).filter(([label]) => !/^this(\.|$)/.test(label)));
    const inside: Scope = { inCall: true, names: { ...params, ...thisNames, ...outer } };

    // Defaults for parameters run before there is a call to note anything about.
    const head = { ...node, body: undefined, end: fn.body.start } as unknown as AnyNode;
    const upToBody = rewrite(head, { ...scope, inCall: false }, visit);
    // `(a) => (a.b)`: the brackets belong to neither the function nor its body.
    const start = isArrow ? upToBody.slice(0, upToBody.lastIndexOf("=>") + 2) : upToBody;
    return start + functionBody(fn, name, inside);
  };

  const visitClass = (node: AnyNode, scope: Scope): string =>
    rewrite(node, scope, (child, outer) => {
      if (child.type !== "ClassBody") return visit(child, outer);

      // `#secret` fields don't show up when `this` is printed, so they are read one by one.
      const own: Names = { this: "this" };
      for (const { type, key } of child.body as (AnyNode & { key: AnyNode })[]) {
        if (type === "PropertyDefinition" && key.type === "PrivateIdentifier") own[`this.#${key.name}`] = `this.#${key.name}`;
      }
      return rewrite(child, outer, (member, here) =>
        member.type === "MethodDefinition"
          ? rewrite(member, here, (part) =>
              part === member.value ? visitFunction(part, keyName(member.key), here, own) : visit(part, here),
            )
          : visit(member, { ...withNames(here, own), inCall: false }),
      );
    });

  const visit = (node: AnyNode, scope: Scope): string => {
    switch (node.type) {
      case "Program":
      case "BlockStatement":
      case "StaticBlock": {
        const inside = withNames(scope, declaredIn(node.body as AnyNode[]));
        return rewrite(node, inside, step);
      }
      case "SwitchStatement": {
        const inside = withNames(scope, declaredIn(node.cases.flatMap((item) => item.consequent)));
        return rewrite(node, inside, (child, here) =>
          child.type === "SwitchCase"
            ? rewrite(child, here, (part, around) => (part === child.test ? visit(part, around) : step(part, around)))
            : visit(child, scope),
        );
      }
      case "IfStatement":
        return rewrite(node, scope, (child, here) => (child === node.test ? visit(child, here) : body(child, here)));
      case "ForStatement":
      case "WhileStatement":
      case "DoWhileStatement": {
        const init = node.type === "ForStatement" ? node.init : null;
        const inside = withNames(scope, init ? declaredIn([init]) : {});
        // Noted every time round, so you can see the check that ends the loop.
        const check = scope.inCall ? mark(lineOf(node.test ?? node), inside) : "";
        return rewrite(node, inside, (child, here) => {
          if (child === node.body) return body(child, here, node.test || !check ? "" : `${check};`);
          if (child === node.test && check) return `(${check},${visit(child, here)})`;
          return visit(child, here);
        });
      }
      case "ForOfStatement":
      case "ForInStatement": {
        const { left } = node;
        const inside = withNames(scope, left.type === "VariableDeclaration" ? declaredIn([left]) : {});
        return rewrite(node, scope, (child, here) =>
          child === node.body ? body(child, inside, scope.inCall ? `${mark(lineOf(node), inside)};` : "") : visit(child, here),
        );
      }
      case "CatchClause":
        return rewrite(node, withNames(scope, Object.fromEntries(boundNames(node.param ?? null).map((name) => [name, name]))), visit);
      case "ReturnStatement":
        return node.argument && scope.inCall
          ? `return ${returned(node.argument, lineOf(node), scope)};`
          : source.slice(node.start, node.end);
      case "VariableDeclarator":
      case "Property":
      case "PropertyDefinition":
      case "AssignmentExpression":
      case "AssignmentPattern": {
        // Functions are named after what they are assigned to.
        const name = "id" in node ? nameOf(node.id) : "key" in node ? keyName(node.key) : nameOf(node.left);
        return rewrite(node, scope, (child, here) =>
          FUNCTIONS.includes(child.type)
            ? visitFunction(child, name, here, node.type === "Property" && (node.method || node.kind !== "init") ? { this: "this" } : {})
            : visit(child, here),
        );
      }
      case "CallExpression":
      case "NewExpression":
        return rewrite(node, scope, (child, here) =>
          FUNCTIONS.includes(child.type) && child !== node.callee
            ? visitFunction(child, `${nameOf(node.callee)} callback`, here)
            : visit(child, here),
        );
      case "FunctionDeclaration":
      case "FunctionExpression":
      case "ArrowFunctionExpression":
        return visitFunction(node, (node.type !== "ArrowFunctionExpression" && node.id?.name) || "function", scope);
      case "ClassDeclaration":
      case "ClassExpression":
        return visitClass(node, scope);
      default:
        return rewrite(node, scope, visit);
    }
  };

  // acorn's node for the program doesn't always start at 0.
  const all = { ...program, start: 0, end: source.length } as AnyNode;
  return `const __rec=globalThis.__recorder;${visit(all, { names: {}, inCall: false })}`;
}

const keyName = (key: AnyNode): string =>
  key.type === "PrivateIdentifier" ? `#${key.name}` : key.type === "Literal" ? String(key.value) : nameOf(key);

function nameOf(node: AnyNode): string {
  if (node.type === "Identifier") return node.name;
  if (node.type === "MemberExpression") return keyName(node.property);
  return "function";
}

/** Runs next to the tests. Keep it plain JavaScript: nothing compiles it. */
export const RECORDER = `
import { writeFileSync } from "node:fs";
import { inspect } from "node:util";

const MAX = ${MAX_STEPS};
const calls = [];
const steps = [];
const last = [];
let current = null;
let seen = 0;
let lastError;

const show = (value) => {
  if (typeof value === "function") return "function " + (value.name || "without a name");
  try {
    const text = inspect(value, { depth: 2, breakLength: Infinity, maxArrayLength: 20, maxStringLength: 120, compact: true });
    return text.length > 300 ? text.slice(0, 300) + "…" : text;
  } catch {
    return "(can't be shown)";
  }
};

function note(call, line, type, reads, value) {
  if (call === null) return;
  current = call;
  seen += 1;
  if (seen > 1e6) throw new Error(${JSON.stringify(ENDLESS)});
  if (seen > MAX) return;
  const vars = {};
  for (const name in reads) {
    try {
      const value = reads[name]();
      if (value !== undefined || name !== "this") vars[name] = show(value);
    } catch {
      // Not set yet at this point.
    }
  }
  last[call] = { line, vars };
  steps.push({ call, line, type, vars, ...(type === "line" ? {} : { value: show(value) }) });
}

globalThis.__recorder = {
  enter(name, file) {
    // Everything starts in the test file. What runs before that is only loading.
    if (calls.length === 0 && !file.startsWith("test/")) return null;
    if (seen > MAX) return current;
    calls.push({ name, file, parent: current });
    return (current = calls.length - 1);
  },
  exit(call) {
    if (call !== null && current === call) current = calls[call].parent;
  },
  line(call, line, reads) {
    note(call, line, "line", reads);
  },
  returned(call, line, value, reads) {
    note(call, line, "return", reads, value);
    return value;
  },
  threw(call, error) {
    // An error passes through every call on its way out. Note it where it started.
    if (error !== lastError && call !== null && seen < MAX) {
      const { line, vars } = last[call] ?? { line: 1, vars: {} };
      const value = error instanceof Error ? error.name + ": " + error.message : show(error);
      steps.push({ call, line, type: "throw", vars, value });
    }
    lastError = error;
    return error;
  },
};

process.on("exit", () => {
  writeFileSync(${JSON.stringify(REPLAY_FILE)}, JSON.stringify({ calls, steps, cut: seen > MAX }));
});
`;
