import type { Step } from "@/features/challenges/libs/replay";

export const DEMO_CODE = `export function average(ratings) {
  let sum = 0;
  for (const rating of ratings) {
    sum += rating;
  }
  return sum / ratings.length;
}
`;

const ratings = "[ 5, '4', 3 ]";

/** A real recording of `average([5, "4", 3])`. replay.test.ts makes it again to check. */
export const DEMO_STEPS: Omit<Step, "call">[] = [
  { line: 2, type: "line", vars: { ratings } },
  { line: 3, type: "line", vars: { sum: "0", ratings } },
  { line: 3, type: "line", vars: { rating: "5", sum: "0", ratings } },
  { line: 4, type: "line", vars: { rating: "5", sum: "0", ratings } },
  { line: 3, type: "line", vars: { rating: "'4'", sum: "5", ratings } },
  { line: 4, type: "line", vars: { rating: "'4'", sum: "5", ratings } },
  { line: 3, type: "line", vars: { rating: "3", sum: "'54'", ratings } },
  { line: 4, type: "line", vars: { rating: "3", sum: "'54'", ratings } },
  { line: 6, type: "line", vars: { sum: "'543'", ratings } },
  { line: 6, type: "return", vars: { sum: "'543'", ratings }, value: "181" },
];
