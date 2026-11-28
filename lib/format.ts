import { site } from "./site";

const money = new Intl.NumberFormat(site.locale, {
  style: "currency",
  currency: site.currency,
  maximumFractionDigits: 2,
});

export function formatPrice(value: number | string | null | undefined) {
  return money.format(Number(value ?? 0));
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat(site.locale, { dateStyle: "medium", timeStyle: "short", timeZone: site.timeZone }).format(new Date(value));
}

export function orderNumber(n: number) {
  return `TC-${n}`;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Percentage off when a compare-at price is set, else 0. */
export function discount(p: { price: number | string; compare_at_price: number | string | null }) {
  const was = Number(p.compare_at_price ?? 0);
  return was > Number(p.price) ? Math.round((1 - Number(p.price) / was) * 100) : 0;
}
