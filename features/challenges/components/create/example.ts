/** Something to try the page with, so nobody starts from an empty editor. */
export const EXAMPLE = {
  fileName: "seats.js",
  code: `// Finds seats that are next to each other for a group at the cinema.
export function findSeats(row, groupSize) {
  let run = [];

  for (const seat of row) {
    if (seat.taken) {
      run = [];
      continue;
    }
    run.push(seat.number);
    if (run.length === groupSize) return run;
  }

  return null;
}

export function seatsLeft(rows) {
  return rows.flat().filter((seat) => !seat.taken).length;
}

/** Groups of eight or more pay 15% less. */
export function price(groupSize, perSeat) {
  const total = groupSize * perSeat;
  return groupSize >= 8 ? Math.round(total * 0.85) : total;
}
`,
  tests: `import assert from "node:assert/strict";
import test from "node:test";
import { findSeats, price, seatsLeft } from "../src/seats.js";

// "x" is taken, "." is free
const row = (plan) => [...plan].map((mark, i) => ({ number: i + 1, taken: mark === "x" }));

test("finds the first seats together", () => {
  assert.deepEqual(findSeats(row("x..x..."), 2), [2, 3]);
});

test("skips gaps that are too small", () => {
  assert.deepEqual(findSeats(row("..x..."), 3), [4, 5, 6]);
});

test("gives nothing when the group doesn't fit", () => {
  assert.equal(findSeats(row("..x.."), 3), null);
});

test("counts free seats in every row", () => {
  assert.equal(seatsLeft([row("x.."), row("xx.")]), 3);
});

test("small groups pay the full price", () => {
  assert.equal(price(7, 1000), 7000);
});

test("the discount starts at exactly eight people", () => {
  assert.equal(price(8, 1000), 6800);
});
`,
};
