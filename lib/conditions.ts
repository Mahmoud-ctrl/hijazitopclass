/**
 * Product conditions. Three are built in; the owner can type others in the
 * product form ("Open box"). Like brands, a custom one is just text on the
 * product: it is offered again while any product uses it, and disappears after.
 */
const BUILT_IN: Record<string, string> = { new: "New", refurbished: "Refurbished", used: "Used" };
export const BUILT_IN_CONDITIONS = Object.keys(BUILT_IN);

/** Also enforced by the database (supabase/006-custom-conditions.sql). */
export const MAX_CONDITION_LENGTH = 30;

export const conditionLabel = (condition: string) => (Object.hasOwn(BUILT_IN, condition) ? BUILT_IN[condition] : condition);

/** Unique conditions: the built-in ones first, then custom ones by name. */
export function sortConditions(conditions: string[]) {
  const set = new Set(conditions);
  return [
    ...BUILT_IN_CONDITIONS.filter((c) => set.has(c)),
    ...[...set].filter((c) => !Object.hasOwn(BUILT_IN, c)).sort((a, b) => a.localeCompare(b, "en")),
  ];
}

/**
 * What to store for a typed or picked condition. "open BOX" becomes the existing
 * "Open box", so the shop filter doesn't list the same condition twice. Commas
 * separate values in the shop's filter links, so they can't be part of a name.
 */
export function matchCondition(raw: string, existing: string[]) {
  const name = raw.replace(/,/g, " ").replace(/\s+/g, " ").trim();
  return [...BUILT_IN_CONDITIONS, ...existing].find((c) => c.toLowerCase() === name.toLowerCase()) ?? name;
}
