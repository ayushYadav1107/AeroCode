import type { PracticeBug } from "@/features/challenges/libs/practice";

export const SECONDS = 180;
export const LIVES = 3;
/** More than anyone can find in the time. */
const MOST = 50;
/** Nobody reads more than this with a clock running. */
const LONGEST = 45;

const shuffle = <T,>(items: T[]): T[] =>
  items
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);

/** A few easy ones to warm up, then anything. The same project never comes twice in a row. */
export function pickRound(all: PracticeBug[]): string[] {
  const short = shuffle(all.filter(({ shown: [first, last] }) => last - first < LONGEST));
  const easy = short.filter(({ difficulty }) => difficulty === "Easy").slice(0, 4);
  const left = [...easy, ...short.filter((bug) => !easy.includes(bug))];

  const round: PracticeBug[] = [];
  while (round.length < MOST && left.length > 0) {
    const next = left.findIndex(({ title }) => title !== round.at(-1)?.title);
    round.push(...left.splice(Math.max(next, 0), 1));
  }
  return round.map(({ slug }) => slug);
}
