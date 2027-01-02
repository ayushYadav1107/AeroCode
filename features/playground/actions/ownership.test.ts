// run: npm test
// Runs the real server actions against an in-memory stand-in for Prisma.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

type Row = Record<string, unknown>;
type Args = { where: Row; data: Row };

const world = {
  user: null as { id: string } | null,
  playgrounds: [] as Row[],
  savedTrees: [] as string[],
};

const match = (where: Row) =>
  world.playgrounds.filter((row) => Object.entries(where).every(([k, v]) => row[k] === v));
const matchOrThrow = (where: Row) => {
  const [row] = match(where);
  if (!row) throw new Error("P2025: record not found");
  return row;
};

Object.assign(globalThis, {
  __stubs: {
    "@/features/auth/actions": "export const currentUser = globalThis.__currentUser",
    "@/lib/db": "export const db = globalThis.__db",
    "next/cache": "export const revalidatePath = () => {}",
    "next/navigation": "export const redirect = () => {}",
  },
  __currentUser: async () => world.user,
  __db: {
    playground: {
      findUnique: async ({ where }: Args) => match(where)[0] ?? null,
      findMany: async ({ where }: Args) => match(where),
      create: async ({ data }: Args) => (world.playgrounds.push({ id: "new", ...data }), data),
      update: async ({ where, data }: Args) => Object.assign(matchOrThrow(where), data),
      delete: async ({ where }: Args) => {
        const row = matchOrThrow(where);
        world.playgrounds = world.playgrounds.filter((other) => other !== row);
      },
    },
    templateFile: {
      upsert: async ({ where }: Args) => void world.savedTrees.push(String(where.playgroundId)),
    },
  },
});

const actions = await import("./index.ts");
const tree = { folderName: "root", items: [] };

const attempts = {
  save: () => actions.SaveUpdatedCode("p1", tree),
  delete: () => actions.deleteProjectById("p1"),
  edit: () => actions.editProjectById("p1", { title: "hacked", description: "" }),
  duplicate: () => actions.duplicateProjectById("p1"),
};

beforeEach(() => {
  world.playgrounds = [
    { id: "p1", userId: "alice", title: "Mine", description: null, template: "REACT", templateFiles: [] },
  ];
  world.savedTrees = [];
});

for (const [name, attempt] of Object.entries(attempts)) {
  test(`${name}: refused for another user and when signed out`, async () => {
    const before = structuredClone(world.playgrounds);
    for (const user of [{ id: "mallory" }, null]) {
      world.user = user;
      await assert.rejects(attempt);
    }
    assert.deepEqual(world.playgrounds, before);
    assert.deepEqual(world.savedTrees, []);
  });

  test(`${name}: allowed for the owner`, async () => {
    world.user = { id: "alice" };
    await attempt();
  });
}

test("reads return nothing to another user and refuse signed-out callers", async () => {
  world.user = { id: "mallory" };
  assert.equal(await actions.getPlaygroundById("p1"), null);
  assert.deepEqual(await actions.getAllPlaygroundForUser(), []);

  world.user = null;
  await assert.rejects(() => actions.getPlaygroundById("p1"));
  await assert.rejects(() => actions.getAllPlaygroundForUser());
});

test("edit ignores extra fields, so a playground cannot change hands", async () => {
  world.user = { id: "alice" };
  const data = { title: "T", description: "D", userId: "mallory" };
  await actions.editProjectById("p1", data);
  assert.equal(world.playgrounds[0].userId, "alice");
});
