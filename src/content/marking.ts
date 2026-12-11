// What directors mark representatives on. Taken from the Awards page of the
// NMMILE'26 Rules of Procedure: four awards per council, four criteria.

export const MAX_MARK = 10;

export const criteria = [
  { key: "leadership", label: "Leadership", hint: "Conviction, diplomacy and leading the room" },
  { key: "speech", label: "Speech", hint: "Speaking, factual argument and participation" },
  { key: "research", label: "Research", hint: "Facts in debate, depth, and the position paper" },
  { key: "initiative", label: "Initiative", hint: "Executive proposals, debate and other council work" },
] as const;

export type Criterion = (typeof criteria)[number]["key"];

// by: "total" ranks on all four criteria together, otherwise on that one criterion
export const awards: { name: string; by: "total" | Criterion }[] = [
  { name: "Best Leading Representative", by: "total" },
  { name: "Excellence in Speech", by: "speech" },
  { name: "Excellence in Research", by: "research" },
  { name: "Best Initiative in Action", by: "initiative" },
];
