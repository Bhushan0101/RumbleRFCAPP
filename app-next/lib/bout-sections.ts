export const BOUT_SECTIONS = [
  "Main Event",
  "Co-Main",
  "Main",
  "Prelim",
] as const;

export type BoutSection = (typeof BOUT_SECTIONS)[number];

export function isBoutSection(v: unknown): v is BoutSection {
  return typeof v === "string" && (BOUT_SECTIONS as readonly string[]).includes(v);
}
