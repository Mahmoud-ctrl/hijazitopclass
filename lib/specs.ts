import type { Spec } from "./types";

/** Rows per product. A long router or motherboard sheet is ~30 rows once grouped. */
export const MAX_SPEC_ROWS = 100;

// "RAM: 16GB", "RAM：16GB", "RAM<tab>16GB" (pasted from a spec table) or "RAM - 16GB".
const SEPARATORS = [/[:：]/, /\t/, /\s[-–—]\s/];

function splitLine(line: string): { label: string; value: string } | null {
  for (const sep of SEPARATORS) {
    const m = sep.exec(line);
    if (!m) continue;
    const label = line.slice(0, m.index).trim();
    const value = line.slice(m.index + m[0].length).trim();
    if (label && value) return { label, value };
  }
  return null;
}

/** "Interface:" or a short all-caps title like "WIRELESS FEATURES" starts a group. */
function headingOf(line: string): string | null {
  const colon = /^(.+?)\s*[:：]$/.exec(line);
  if (colon) return colon[1].trim();
  const letters = line.replace(/[^A-Za-z]/g, "");
  if (/^[A-Z][A-Z &/-]*$/.test(line) && letters.length >= 6) return line;
  return null;
}

/**
 * Turns the admin's specifications text into rows. Every line is kept; nothing is rejected:
 * - "Label: Value" (or tab / " - ") is a row.
 * - A heading ("Interface:", "SOFTWARE FEATURES") is a row whose value is the plain lines under it.
 * - A plain line ("1 RJ11 Port", "UPnP") continues the row above, one item per line.
 * - A plain line before any row becomes a full-width row with no label.
 */
export function parseSpecs(raw: string): Spec[] {
  const rows: Spec[] = [];
  for (const line of raw.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const pair = splitLine(line);
    const heading = pair ? null : headingOf(line);
    const current = rows[rows.length - 1];
    if (pair) rows.push(pair);
    else if (heading) rows.push({ label: heading, value: "" });
    else if (current) current.value = current.value ? `${current.value}\n${line}` : line;
    else rows.push({ label: "", value: line });
  }
  return rows;
}

/** Back to the text the admin edits; parseSpecs(formatSpecs(rows)) gives the same rows. */
export function formatSpecs(rows: Spec[]): string {
  return rows
    .map(({ label, value }) => {
      if (!label) return value;
      if (!value) return `${label}:`;
      return `${label}: ${value}`;
    })
    .join("\n");
}
