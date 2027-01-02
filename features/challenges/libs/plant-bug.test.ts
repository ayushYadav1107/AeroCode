// run: npm test
import assert from "node:assert/strict";
import test from "node:test";
import { ENDLESS, findBugs, guardLoops, plantBug, type PlantedBug } from "./plant-bug";

/** The broken versions of `source` made by one rule. */
const broken = (rule: PlantedBug["rule"], source: string) =>
  findBugs(source)
    .filter((bug) => bug.rule === rule)
    .map((bug) => plantBug(source, bug));

test("each rule makes the change it is named after", () => {
  assert.deepEqual(broken("compare", "a < b"), ["a <= b"]);
  assert.deepEqual(broken("compare", "a >= b"), ["a > b"]);
  assert.deepEqual(broken("compare", "a === b"), []);
  assert.deepEqual(broken("offByOne", "list[i + 1]"), ["list[i]"]);
  assert.deepEqual(broken("andOr", "a && b"), ["a || b"]);
  assert.deepEqual(broken("andOr", "a ?? b"), ["a || b"]);
  assert.deepEqual(broken("lostNot", "if (!ok) stop()"), ["if (ok) stop()"]);
  assert.deepEqual(broken("lostAwait", "await save(x)"), ["save(x)"]);
  assert.deepEqual(broken("lostCopy", "f([...list])"), ["f(list)"]);
  assert.deepEqual(broken("lostCopy", "f({ ...item })"), ["f(item)"]);
  assert.deepEqual(broken("lostCopy", "f([...list, x])"), []);
  assert.deepEqual(broken("swappedOrder", "a.x - b.x"), ["b.x - a.x"]);
  assert.deepEqual(broken("swappedOrder", "copy(from, to)"), ["copy(to, from)"]);
  assert.deepEqual(broken("wrongMath", "Math.floor(x)"), ["Math.round(x)"]);
  assert.deepEqual(broken("wrongMath", "a * b"), ["a / b"]);
});

test("finds the operator between the operands, not inside them", () => {
  assert.deepEqual(broken("compare", '"<" < b'), ['"<" <= b']);
});

test("a removed line leaves no gap behind", () => {
  const source = "function f(x) {\n  if (!x) return 0;\n  count -= 1;\n  return x;\n}\n";
  assert.deepEqual(broken("lostGuard", source), ["function f(x) {\n  count -= 1;\n  return x;\n}\n"]);
  assert.deepEqual(broken("lostStep", source), ["function f(x) {\n  if (!x) return 0;\n  return x;\n}\n"]);
});

test("says which line and function the bug is in", () => {
  const source = "class Box {\n  #size = 0;\n  fits(n) {\n    return n < this.#size;\n  }\n}\n";
  const [bug] = findBugs(source);
  assert.equal(bug.line, 4);
  assert.equal(bug.inside, "fits");
});

test("the same file always gives the same ids", () => {
  const source = "export const f = (a, b) => (a < b && !a ? a - b : a + 1);";
  assert.deepEqual(findBugs(source), findBugs(source));
  assert.deepEqual(findBugs(source).map((bug) => bug.id), [0, 1, 2, 3, 4].slice(0, findBugs(source).length));
});

test("refuses code it can't read", () => {
  assert.throws(() => findBugs("const = 1"), SyntaxError);
});

test("guarded loops stop on their own, and normal ones still work", async () => {
  const load = (source: string) => import(`data:text/javascript,${encodeURIComponent(guardLoops(source))}`);
  for (const loop of ["while (true) n += 1;", "for (;;) { n += 1; }", "do n += 1; while (true)"]) {
    Object.assign(globalThis, { __rounds: 0 });
    const { run } = await load(`export function run() {\n  let n = 0;\n  ${loop}\n}`);
    assert.throws(run, { message: ENDLESS });
  }
  Object.assign(globalThis, { __rounds: 0 });
  const source = "export let sum = 0;\nfor (const n of [1, 2, 3]) for (let i = 0; i < n; i++) sum += i;\nexport const line = new Error().stack;";
  const { sum, line } = await load(source);
  assert.equal(sum, 4);
  assert.match(line, /:3:/);
});
