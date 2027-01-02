/** The kinds of bug people practise, in the order they are shown. */
export const SKILLS = {
  logic: { label: "Conditions", blurb: "Wrong checks, missing guards, and/or mix-ups" },
  boundary: { label: "Boundaries", blurb: "Off by one, first and last items, empty lists" },
  data: { label: "Data shapes", blurb: "Strings that should be numbers, odd input, sorting" },
  state: { label: "State", blurb: "Shared objects, values that are never updated" },
  async: { label: "Async", blurb: "Races, missing awaits, lost errors" },
  time: { label: "Numbers and dates", blurb: "Rounding, time zones, months of different lengths" },
  resource: { label: "Leaks and speed", blurb: "Things never cleaned up, work done twice" },
  security: { label: "Security", blurb: "Input that gets somewhere it shouldn't" },
} as const;

export type Skill = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as Skill[];

export const isSkill = (value: unknown): value is Skill =>
  typeof value === "string" && Object.hasOwn(SKILLS, value);
