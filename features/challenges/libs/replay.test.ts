// run: npm test
// Whether every challenge still behaves the same while it is recorded is checked in challenges.test.ts.
import assert from "node:assert/strict";
import test from "node:test";
import { DEMO_CODE, DEMO_STEPS } from "../../home/demo-replay";
import { addRecording, type Replay } from "./replay";
import { originOf, stepOver } from "../hooks/useReplay";
import { runInNode } from "./run-in-node";

/** Records a test called "t" with this body. `src` is imported as `m`. */
async function record(src: string, body: string) {
  const files = {
    "src/m.js": src,
    "test/m.test.js": `import assert from "node:assert/strict";\nimport test from "node:test";\nimport * as m from "../src/m.js";\ntest("t", async () => {\n${body}\n});\n`,
  };
  const { tests, replay } = await runInNode({ files, testFile: "test/m.test.js" }, {}, 20_000, "t");
  const inSource = replay!.steps.filter(({ call }) => replay!.calls[call].file === "src/m.js");
  return { result: tests[0], replay: replay as Replay, steps: inSource };
}

test("notes the line and every variable before each statement", async () => {
  const { steps } = await record(
    "export function total(prices) {\n  let sum = 0;\n  for (const price of prices) {\n    sum += price;\n  }\n  return sum;\n}\n",
    "m.total([5, 7]);",
  );
  assert.deepEqual(steps.map(({ line, type }) => `${line} ${type}`), [
    "2 line", "3 line", "3 line", "4 line", "3 line", "4 line", "6 line", "6 return",
  ]);
  // `sum` isn't there before its own line has run.
  assert.deepEqual(steps[0].vars, { prices: "[ 5, 7 ]" });
  assert.deepEqual(steps[5].vars, { price: "7", sum: "5", prices: "[ 5, 7 ]" });
  assert.equal(steps.at(-1)!.value, "12");
});

test("knows who called what, and where an error started", async () => {
  const { replay, result } = await record(
    "const inner = (x) => { throw new Error('no ' + x); };\nexport function outer() {\n  return inner(1);\n}\n",
    "m.outer();",
  );
  assert.equal(result.ok, false);
  const names = replay.calls.map(({ name, parent }) => [name, parent]);
  assert.deepEqual(names, [["test callback", null], ["outer", 0], ["inner", 1]]);
  const thrown = replay.steps.filter(({ type }) => type === "throw");
  assert.equal(thrown.length, 1);
  assert.deepEqual([thrown[0].call, thrown[0].value, thrown[0].vars], [2, "Error: no 1", { x: "1" }]);
});

test("finds where a value came from, and steps over calls", async () => {
  const { replay, steps } = await record(
    "const twice = (n) => {\n  return n * 2;\n};\nexport function run(a) {\n  const b = twice(a);\n  const c = b + 1;\n  return c;\n}\n",
    "m.run(3);",
  );
  const stepAt = (line: number, type = "line") => replay.steps.indexOf(steps.find((step) => step.line === line && step.type === type)!);
  // b was made by the return inside twice(), c by the line above, and a by the test that passed it in.
  assert.equal(originOf(replay.steps, stepAt(7), "b"), stepAt(2, "return"));
  assert.equal(originOf(replay.steps, stepAt(7), "c"), stepAt(6));
  assert.equal(replay.calls[replay.steps[originOf(replay.steps, stepAt(7), "a")].call].file, "test/m.test.js");

  assert.equal(stepOver(replay, stepAt(5)), stepAt(6));
  assert.equal(stepOver(replay, stepAt(2)), stepAt(2, "return"));
});

test("shows #private fields", async () => {
  const { steps } = await record(
    "export class Box {\n  #items = [];\n  add(item) {\n    this.#items.push(item);\n    return this;\n  }\n}\n",
    "new m.Box().add(1);",
  );
  assert.equal(steps.at(-1)!.vars["this.#items"], "[ 1 ]");
});

test("stops loops that never end, and keeps the first steps", async () => {
  const { result, replay } = await record("export function run() {\n  let n = 0;\n  while (true) n += 1;\n}\n", "m.run();");
  assert.match(result.error!, /never ends/);
  assert.equal(replay.cut, true);
  assert.equal(replay.steps.length, 2_000);
});

test("the demo on the home page is a real recording", async () => {
  const { steps } = await record(DEMO_CODE, 'm.average([5, "4", 3]);');
  assert.deepEqual(
    steps.map(({ line, type, vars, value }) => ({ line, type, vars, ...(value && { value }) })),
    DEMO_STEPS,
  );
});

// One of everything, so the changes above can't alter what code does.
const EVERYTHING = `
const log = [];
export default log;
export const later = () => ({ a: 1, ["b" + 2]: [...log] });
export function hoisted({ a, b: [c = a, ...rest] = [] } = {}, d = (() => a)()) {
  outer: for (let i = 0; ; i++) {
    for (const key in { x: 1, y: 2 }) {
      if (key === "y") continue outer;
      if (i > 2) break outer; else if (i === 1) log.push(key + i);
      else { const a = "inner"; log.push(a); }
    }
  }
  switch (c) { case 1: { log.push("one"); } case 2: const z = 3; log.push(z); break; default: log.push("none"); }
  let n = 3;
  do n--; while (n > 0)
  while (n < 2) n++;
  try { null.x; } catch { log.push("caught"); } finally { log.push("finally"); }
  try { throw 5; } catch ({ message = "five" }) { log.push(message); }
  return inner(), [a, c, d, rest, n]
  function inner() { log.push(typeof this); }
}
export class Base { constructor(x) { this.x = x; } static make() { return new this(1); } get double() { return this.x * 2; } }
export class Child extends Base {
  static count = 0; static { Child.count += 1; }
  #hidden = 1; bump = (by = 1) => (this.#hidden += by);
  constructor() { super(4); return; }
  set value(v) { this.#hidden = v; }
  async *items() { yield this.#hidden; yield* [await 2, 3]; }
  has(o) { return #hidden in o && o?.bump?.(2); }
}
export const object = { plain() { return this === object; }, get g() { return 1; }, arrow: async x => x ** 2, f: function* () { const got = yield 1; return got; } };
export const tagged = ((s, ...v) => s.raw.join("|") + v)\`a\${1}b\${(() => 2)()}\`;
export const regex = /=>{}/g.test("=>{}") && "text with => { return }";
`;

test("recorded code does exactly what it did before", async () => {
  const check = `
  const out = [m.hoisted({ a: 1, b: [undefined, 8, 9] }), m.hoisted(), m.later()];
  const child = new m.Child();
  child.value = 7;
  for await (const item of child.items()) out.push(item);
  out.push(child.bump(), child.has(child), child.double, m.Child.count, m.Base.make().x, m.object.plain(), m.object.g);
  out.push(await m.object.arrow(3), [...m.object.f()], m.tagged, m.regex, m.default);
  assert.equal(JSON.stringify(out), "");`;
  const plain = await runInNode({
    files: {
      "src/m.js": EVERYTHING,
      "test/m.test.js": `import assert from "node:assert/strict";\nimport test from "node:test";\nimport * as m from "../src/m.js";\ntest("t", async () => {\n${check}\n});\n`,
    },
    testFile: "test/m.test.js",
  });
  const recorded = await record(EVERYTHING, check);
  assert.match(recorded.result.error!, /finally/, "the sample must run to its end");
  assert.equal(recorded.result.error, plain.tests[0].error);
});

test("keeps every line where it was, and refuses code it can't read", () => {
  assert.equal(addRecording(EVERYTHING, "src/m.js").split("\n").length, EVERYTHING.split("\n").length);
  assert.throws(() => addRecording("const = 1", "src/m.js"), SyntaxError);
});
