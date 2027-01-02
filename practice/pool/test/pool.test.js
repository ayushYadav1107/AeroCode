import assert from "node:assert/strict";
import test from "node:test";
import { createPool } from "../src/pool.js";

/** Counts the connections that were opened and closed. */
function fakeDatabase() {
  const made = [];
  const open = async () => {
    const connection = { id: made.length + 1, closed: 0, close: () => (connection.closed += 1) };
    made.push(connection);
    return connection;
  };
  return { made, open };
}

/** Work that goes on until it is told to stop. */
function job() {
  let finish;
  const done = new Promise((resolve) => (finish = resolve));
  return { run: () => done, finish };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

test("gives back what the work returns", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const pool = createPool(fakeDatabase());
  assert.equal(await pool.use(async (connection) => connection.id * 10), 10);
});

test("uses the same connection again", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const database = fakeDatabase();
  const pool = createPool(database);
  await pool.use(async () => {});
  await pool.use(async () => {});
  assert.equal(database.made.length, 1);
  assert.deepEqual(pool.stats(), { total: 1, idle: 1, waiting: 0 });
});

test("never opens more than the limit, and the rest wait", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const database = fakeDatabase();
  const pool = createPool(database);
  const jobs = [job(), job(), job()];
  const all = jobs.map(({ run }) => pool.use(run));
  await settle();
  assert.deepEqual(pool.stats(), { total: 2, idle: 0, waiting: 1 });
  jobs.forEach(({ finish }) => finish());
  await Promise.all(all);
  assert.equal(database.made.length, 2);
  assert.deepEqual(pool.stats(), { total: 2, idle: 2, waiting: 0 });
});

test("takes the connection back when the work fails", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const pool = createPool(fakeDatabase());
  await assert.rejects(pool.use(async () => { throw new Error("bad query"); }), /bad query/);
  assert.equal(pool.stats().idle, 1);
});

test("closes connections nobody has needed for a while", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const database = fakeDatabase();
  const pool = createPool({ ...database, idleMs: 500 });
  await pool.use(async () => {});
  t.mock.timers.tick(499);
  assert.equal(database.made[0].closed, 0);
  t.mock.timers.tick(1);
  assert.equal(database.made[0].closed, 1);
  assert.deepEqual(pool.stats(), { total: 0, idle: 0, waiting: 0 });
});

test("doesn't close a connection that is in use again", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const database = fakeDatabase();
  const pool = createPool({ ...database, idleMs: 500 });
  await pool.use(async () => {});
  const long = job();
  const running = pool.use(long.run);
  await settle();
  t.mock.timers.tick(600);
  assert.equal(database.made[0].closed, 0);
  long.finish();
  await running;
});

test("a connection that can't be opened doesn't use up a place", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const pool = createPool({ open: async () => { throw new Error("no database"); } });
  await assert.rejects(pool.use(async () => {}), /no database/);
  assert.equal(pool.stats().total, 0);
});

test("people in line get a turn when opening fails", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const database = fakeDatabase();
  let fails = true;
  const open = async () => {
    if (!fails) return database.open();
    fails = false;
    throw new Error("no database");
  };
  const pool = createPool({ open, max: 1 });
  const first = pool.use(async () => "first");
  const second = pool.use(async () => "second");
  await assert.rejects(first, /no database/);
  await settle();
  assert.deepEqual(pool.stats(), { total: 1, idle: 1, waiting: 0 });
  assert.equal(await second, "second");
});
