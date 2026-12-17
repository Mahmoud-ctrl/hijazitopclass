import type { Category, Product } from "./types";

/**
 * Catalog search that runs in the browser: the header search box (against
 * /search-index.json) and /shop?q=... (against the catalog the page holds).
 * Both go through searchProducts(), so they always agree.
 */

type SearchCategory = Pick<Category, "id" | "name" | "parent_id">;
type SearchProduct = Pick<Product, "name" | "brand" | "description" | "category_id">;

/** Words that say nothing about the product ("bag for laptop"). */
const FILLER = new Set(["a", "an", "and", "for", "in", "of", "the", "with"]);

/**
 * Other words for the same thing, as shoppers type them (singular). Gaming
 * laptops here are listed by their RTX card and rarely say "gaming".
 */
const ALSO: Record<string, string> = { headphone: "headset", headset: "headphone", notebook: "laptop", gaming: "rtx" };

/** Lower-case words. Sizes are one word however they're typed: 16 GB = 16GB, 27" = 27-inch. */
function toWords(text: string): string[] {
  return (
    text
      .replace(/[™®©]/g, " ")
      .replace(/(\d)\s*(?:["″”“]|''|′′)/g, "$1 inch ")
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/\bwi[\s-]fi\b/g, "wifi")
      .replace(/\bmice\b/g, "mouse")
      .replace(/(\d)\.0(?=[\s-]*inch)/g, "$1")
      .replace(/(\d)[\s-]+(gb|tb|hz|mhz|ghz|mah|inch|w)(?![\p{L}\p{N}])/gu, "$1$2")
      .match(/[\p{L}\p{N}]+(?:\.\d+[\p{L}\p{N}]*)*/gu) ?? []
  );
}

const singular = (word: string) => (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word);

/** What the shopper is looking for, one entry per word. All of them must match. */
export function queryWords(query: string): string[] {
  const words = toWords(query.slice(0, 60));
  const useful = words.filter((w) => !FILLER.has(w));
  return (useful.length ? useful : words).map(singular);
}

/** Neighbours written as one word. Not two numbers: "50/60Hz" isn't a 5060. */
const join = (a: string, b: string) => (/\d$/.test(a) && /^\d/.test(b) ? "" : a + b);

/** Text prepared for "has a word starting with ..." lookups: " word word word ". */
type Field = { words: string; joined: string };

function toField(text: string | null | undefined): Field {
  const words = toWords(text ?? "");
  // "RTX5080" is also found by "5080", and a 15.6-inch screen by "15 inch".
  const extra = words.flatMap((w) => {
    const part = /^\p{L}{2,}(\d{3,}.*)$/u.exec(w)?.[1];
    const inches = /^(\d+)\.\d+inch$/.exec(w)?.[1];
    return [...(part ? [part] : []), ...(inches ? [`${inches}inch`] : [])];
  });
  // "Back Pack" is found by "backpack", "RTX 5060" by "rtx5060".
  const joined = words.slice(1).map((w, i) => join(words[i], w)).filter(Boolean);
  return { words: ` ${[...words, ...extra].join(" ")} `, joined: ` ${joined.join(" ")} ` };
}

function has(field: Field, word: string) {
  return field.words.includes(` ${word}`) || (word.length > 3 && field.joined.includes(` ${word}`));
}

/** The category and its parent: products under Laptops > HP are found by "laptop" and by "hp". */
function categoryPathNames(categories: SearchCategory[], id: string | null): string[] {
  const category = categories.find((c) => c.id === id);
  if (!category) return [];
  const parent = categories.find((c) => c.id === category.parent_id);
  return parent ? [parent.name, category.name] : [category.name];
}

const nameKey = (name: string) => toWords(name).map(singular).join(" ");

/** Descriptions are whole spec sheets, so each product is only prepared once. */
const prepared = new WeakMap<SearchProduct, { name: Field; brand: Field; description: Field }>();
function prepare(p: SearchProduct) {
  let fields = prepared.get(p);
  if (!fields) {
    fields = { name: toField(p.name), brand: toField(p.brand), description: toField(p.description) };
    prepared.set(p, fields);
  }
  return fields;
}

const IS_CATEGORY = 10;
const IN_DESCRIPTION = 1;

/**
 * Products matching every word of the query, best match first (ties keep the
 * order given). Being in a category the query names counts most, so "laptop"
 * lists laptops before laptop bags; then name, brand and category words.
 *
 * Spec sheets mention keyboards, mice and headphones on every laptop, so
 * products that match nowhere but the description are only used when nothing
 * matches better.
 */
export function searchProducts<T extends SearchProduct>(products: T[], categories: SearchCategory[], query: string): T[] {
  const words = queryWords(query);
  if (!words.length) return [];
  const phrase = words.join(" ");

  const paths = new Map<string | null, { field: Field; keys: string[] }>();
  const pathOf = (id: string | null) => {
    let path = paths.get(id);
    if (!path) {
      const names = categoryPathNames(categories, id);
      path = { field: toField(names.join(" ")), keys: names.map(nameKey) };
      paths.set(id, path);
    }
    return path;
  };

  const scored = products.flatMap((product) => {
    const { name, brand, description } = prepare(product);
    const path = pathOf(product.category_id);

    const scoreOne = (word: string) => {
      // From three letters on, so "lapt" already means Laptops while it's being typed.
      if (path.keys.some((k) => k === word || (word.length > 2 && !k.includes(" ") && k.startsWith(word)))) return IS_CATEGORY;
      if (name.words.includes(` ${word} `)) return 5;
      if (has(name, word) || has(brand, word)) return 4;
      if (has(path.field, word)) return 3;
      return has(description, word) ? IN_DESCRIPTION : 0;
    };
    const score = (word: string) => {
      const also = ALSO[word] ? scoreOne(ALSO[word]) : 0;
      // A headphone jack in a spec sheet doesn't make a laptop a headset.
      return Math.max(scoreOne(word), also > IN_DESCRIPTION ? also : 0);
    };
    // "back pack" finds "backpack"
    const joined = words.slice(1).map((w, i) => {
      const both = join(words[i], w);
      return both ? score(both) : 0;
    });
    const scores = words.map((w, i) => Math.max(score(w), joined[i - 1] ?? 0, joined[i] ?? 0));
    if (scores.includes(0)) return [];

    let total = scores.reduce((a, b) => a + b, 0);
    if (words.length > 1 && path.keys.includes(phrase)) total += IS_CATEGORY;
    if (name.words.startsWith(` ${phrase}`)) total += 2;
    // A keyboard before an adapter "for keyboard and mouse".
    if (words.some((w) => has(path.field, w))) total += 3;
    return [{ product, total, direct: scores.some((s) => s > IN_DESCRIPTION) }];
  });

  const direct = scored.filter((s) => s.direct);
  return (direct.length ? direct : scored).sort((a, b) => b.total - a.total).map((s) => s.product);
}

/** Categories matching every word, e.g. "hp laptop" -> HP (in Laptops). */
export function searchCategories<T extends SearchCategory>(categories: T[], query: string): T[] {
  const words = queryWords(query);
  if (!words.length) return [];
  return categories.filter((c) => {
    const path = toField(categoryPathNames(categories, c.id).join(" "));
    const own = toField(c.name);
    // At least one word is its own name: "laptop" suggests Laptops, not every brand in it.
    return words.every((w) => has(path, w)) && words.some((w) => has(own, w));
  });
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
  /** `parent` tells apart categories with the same name (Laptops > Asus, Monitors > Asus). */
  categories: { name: string; slug: string; parent: string | null }[];
  products: Omit<SearchIndex["products"][number], "description" | "category_id">[];
  total: number;
};

export const NO_SUGGESTIONS: SearchSuggestion = { categories: [], products: [], total: 0 };

/** Live suggestions for the search box: matching categories and the best product matches. */
export function suggest(index: SearchIndex, query: string): SearchSuggestion {
  if (query.trim().length < 2) return NO_SUGGESTIONS;
  const products = searchProducts(index.products, index.categories, query);
  return {
    categories: searchCategories(index.categories, query)
      .slice(0, 3)
      .map((c) => ({ name: c.name, slug: c.slug, parent: index.categories.find((p) => p.id === c.parent_id)?.name ?? null })),
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    products: products.slice(0, 6).map(({ description, category_id, ...p }) => p),
    total: products.length,
  };
}
