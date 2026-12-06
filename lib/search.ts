import { categoryWithChildren } from "./categories";
import type { Category, Product } from "./types";

/**
 * Catalog search that runs in the browser: the header search box (against
 * /search-index.json) and /shop?q=... (against the catalog the page holds).
 */

/** Strips characters the old Supabase (PostgREST) search couldn't take, so results match it. */
export function searchNeedle(q: string) {
  return q.replace(/[,()*%\:"']/g, " ").trim().slice(0, 60).toLowerCase();
}

/** Case-insensitive "contains" on name, brand and description. */
export function matchesSearch(p: Pick<Product, "name" | "brand" | "description">, needle: string) {
  return [p.name, p.brand, p.description].some((s) => s?.toLowerCase().includes(needle));
}

export type SearchIndex = {
  categories: Pick<Category, "id" | "name" | "slug" | "parent_id">[];
  products: {
    name: string;
    slug: string;
    brand: string | null;
    description: string | null;
    price: number;
    compare_at_price: number | null;
    image: string | null;
    category: string | null;
    categorySlug: string | null;
    category_id: string | null;
  }[];
};

export type SearchSuggestion = {
  categories: { name: string; slug: string }[];
  products: Omit<SearchIndex["products"][number], "description" | "category_id">[];
  total: number;
};

export const NO_SUGGESTIONS: SearchSuggestion = { categories: [], products: [], total: 0 };

/** Live suggestions for the search box: matching categories and the best product matches. */
export function suggest(index: SearchIndex, query: string): SearchSuggestion {
  const q = query.trim().slice(0, 60);
  if (q.length < 2) return NO_SUGGESTIONS;

  const needle = q.toLowerCase();
  const text = searchNeedle(q);
  const textMatches = text ? index.products.filter((p) => matchesSearch(p, text)) : [];

  // "monitor" should also find products in the Monitors category, even if their name doesn't say so.
  const matchedCats = index.categories.filter((c) => c.name.toLowerCase().includes(needle));
  const catIds = new Set(matchedCats.flatMap((c) => categoryWithChildren(index.categories, c.id)));
  const seen = new Set(textMatches.map((p) => p.slug));
  const inCats = catIds.size
    ? index.products.filter((p) => p.category_id !== null && catIds.has(p.category_id) && !seen.has(p.slug))
    : [];
  const products = [...textMatches, ...inCats];

  // Name matches first, then brand, then description-only matches.
  const rank = (p: (typeof products)[number]) =>
    p.name.toLowerCase().startsWith(needle) ? 0 : p.name.toLowerCase().includes(needle) ? 1 : p.brand?.toLowerCase().includes(needle) ? 2 : 3;
  const ranked = [...products].sort((a, b) => rank(a) - rank(b));

  return {
    categories: matchedCats.slice(0, 3).map((c) => ({ name: c.name, slug: c.slug })),
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    products: ranked.slice(0, 6).map(({ description, category_id, ...p }) => p),
    total: textMatches.length,
  };
}
