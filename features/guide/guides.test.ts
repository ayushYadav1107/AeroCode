// run: npm test
// Runs the examples in the guides, so that every bug is real and every fix works.
import assert from "node:assert/strict";
import test from "node:test";
import type { Skill } from "@/features/challenges/skills";
import { GUIDES } from "./guides";

const later = <T,>(value: T) => new Promise<T>((resolve) => setTimeout(resolve, 1, value));

/** Says whether the test named in the guide passes, for each example. */
const CHECKS: Record<Skill, [name: string, passes: (fn: never) => unknown]> = {
  logic: ["canOpenBilling", (can: (user: object) => boolean) => !can({ role: "member" }) && can({ role: "owner" })],
  boundary: ["ticketPrice", (price: (age: number) => number) => price(65) === 800 && price(64) === 1200],
  data: ["parseTags", (parse: (text: string) => string[]) => String(parse("red, blue, red")) === "blue,red"],
  state: [
    "createUser",
    (create: (name: string) => { alerts: string[] }) => {
      create("ann").alerts.push("sale");
      return create("bob").alerts.length === 0;
    },
  ],
  async: ["loadProfile", async (load: (id: number) => Promise<{ name?: string }>) => (await load(1)).name === "Ann"],
  time: ["birthdayIn", (on: (year: number, day: string) => Date) => on(2027, "1994-03-27").getMonth() === 2],
  resource: [
    "openProduct",
    (open: (product: object, page: object) => () => void) => {
      focus.clear();
      open({ id: 1 }, { showPrice() {} })();
      return focus.size === 0;
    },
  ],
  security: [
    "showInvoice",
    async (show: (request: object, user: object) => Promise<string>) =>
      (await show({ params: { id: 1 } }, { id: "eve" })) === "not found" &&
      (await show({ params: { id: 1 } }, { id: "ann" })) === "page",
  ],
};

const focus = new Set<unknown>();
const world = {
  fetchUser: () => later({ name: "Ann" }),
  fetchPosts: () => later([]),
  window: {
    addEventListener: (_: string, fn: unknown) => focus.add(fn),
    removeEventListener: (_: string, fn: unknown) => focus.delete(fn),
  },
  setInterval: () => 0,
  clearInterval: () => {},
  invoices: { find: () => later({ ownerId: "ann" }) },
  notFound: () => "not found",
  page: () => "page",
};

for (const [skill, { puzzle }] of Object.entries(GUIDES)) {
  test(`the ${skill} example is broken, and its fix works`, async () => {
    const [name, passes] = CHECKS[skill as Skill];
    const run = (code: string[]) =>
      passes(new Function(...Object.keys(world), `${code.join("\n")}\nreturn ${name};`)(...Object.values(world)) as never);

    assert.equal(await run(puzzle.code), false);
    assert.equal(await run(puzzle.code.with(puzzle.bug - 1, puzzle.fixed)), true);
  });
}
