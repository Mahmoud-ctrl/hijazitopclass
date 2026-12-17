import { categoryPath, categoryTree, categoryWithChildren } from "@/lib/categories";
import { conditionLabel, sortConditions } from "@/lib/conditions";
import type { ProductSort } from "@/lib/data";
import { discount, formatPrice as money } from "@/lib/format";
import { searchProducts } from "@/lib/search";
import { isInStock } from "@/lib/stock";
import type { Category, Product } from "@/lib/types";

/**
 * Everything /shop shows for a given query string, worked out from the full
 * catalog. Pure, so it runs the same in the prerender and in the browser.
 */

/** "relevance" (best match first) only exists while searching, where it's the default. */
export type ShopSort = ProductSort | "relevance";

export const SORTS: ProductSort[] = ["newest", "price-asc", "price-desc", "name"];

/** Products per page: divides evenly into the 2, 3 and 4 column grids. */
export const PAGE_SIZE = 24;

export const PRICE_BANDS: { label: string; min?: number; max?: number }[] = [
  { label: "Under $100", max: 100 },
  { label: "$100 – $500", min: 100, max: 500 },
  { label: "$500 – $1,000", min: 500, max: 1000 },
  { label: "$1,000 – $2,000", min: 1000, max: 2000 },
  { label: "$2,000 & up", min: 2000 },
];

/** Multi-value params (brand, cond) are deduped and sorted so every order gives the same URL. */
export const MULTI_VALUE_PARAMS = ["brand", "cond"] as const;

const byName = (a: string, b: string) => a.localeCompare(b, "en");

export function normalizeList(values: string[]) {
  return [...new Set(values.map((v) => v.trim()).filter(Boolean))].sort(byName);
}

function list(value: string | null) {
  return value ? normalizeList(value.split(",")) : [];
}

function price(value: string | null | undefined) {
  const n = Number(value);
  return value && Number.isFinite(n) && n >= 0 ? n : undefined;
}

function countBy(products: Product[], key: (p: Product) => string | null) {
  const counts: Record<string, number> = {};
  for (const p of products) {
    const k = key(p);
    if (k) counts[k] = (counts[k] ?? 0) + 1;
  }
  return counts;
}

function priceLabel(min: number | undefined, max: number | undefined) {
  const formatPrice = (n: number | undefined) => money(n).replace(/\.00$/, "");
  if (min !== undefined && max !== undefined) return `${formatPrice(min)} – ${formatPrice(max)}`;
  return min !== undefined ? `${formatPrice(min)} & up` : `Up to ${formatPrice(max)}`;
}

/** Products come newest first, or best match first when searching ("relevance"). */
function sortProducts(products: Product[], sort: ShopSort) {
  const sorted = [...products];
  if (sort === "price-asc") sorted.sort((a, b) => Number(a.price) - Number(b.price));
  else if (sort === "price-desc") sorted.sort((a, b) => Number(b.price) - Number(a.price));
  else if (sort === "name") sorted.sort((a, b) => byName(a.name, b.name));
  else if (sort === "newest") sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return sorted;
}

export type Patch = Record<string, string | undefined>;

function withQuery(path: string, values: Patch) {
  const query = new URLSearchParams();
  Object.entries(values).forEach(([k, v]) => v && query.set(k, v));
  const s = query.toString();
  return s ? `${path}?${s}` : path;
}

/**
 * `category` comes from the page (/shop/<category>); everything else from the
 * query string. Every URL it builds keeps that split.
 */
export function shopState(all: Product[], categories: Category[], params: URLSearchParams, category?: string) {
  const q = params.get("q")?.trim() || undefined;
  const sortParam = params.get("sort") as ProductSort | null;
  const defaultSort: ShopSort = q ? "relevance" : "newest";
  const sort: ShopSort = sortParam && SORTS.includes(sortParam) ? sortParam : defaultSort;
  const inStock = params.get("stock") === "1";

  const tree = categoryTree(categories);
  const current = categories.find((c) => c.slug === category);
  // The group the current category belongs to (itself if it is top-level).
  const group = current ? (tree.find((t) => t.id === current.id || t.id === current.parent_id) ?? null) : null;

  // A parent category shows its subcategories' products too. An unknown slug shows nothing.
  const categoryIds = current ? new Set(categoryWithChildren(categories, current.id)) : null;
  const found = q ? searchProducts(all, categories, q) : all;
  const base =
    category && !current
      ? []
      : sortProducts(
          found.filter(
            (p) =>
              (!categoryIds || (p.category_id !== null && categoryIds.has(p.category_id))) &&
              (!inStock || isInStock(p)),
          ),
          sort,
        );

  // Facet filters are applied separately so each section can show how many
  // products each option would give.
  const min = price(params.get("min"));
  const max = price(params.get("max"));
  const brands = list(params.get("brand"));
  const conds = list(params.get("cond"));
  const onSale = params.get("sale") === "1";

  const tests = {
    price: (p: Product) => (min === undefined || Number(p.price) >= min) && (max === undefined || Number(p.price) <= max),
    brand: (p: Product) => brands.length === 0 || (p.brand !== null && brands.includes(p.brand)),
    cond: (p: Product) => conds.length === 0 || conds.includes(p.condition),
    sale: (p: Product) => !onSale || discount(p) > 0,
  };
  type Facet = keyof typeof tests;
  /** Products passing every filter except the one being counted. */
  const without = (skip?: Facet) =>
    base.filter((p) => (Object.keys(tests) as Facet[]).every((k) => k === skip || tests[k](p)));

  const products = without();
  const brandCounts = countBy(without("brand"), (p) => p.brand);
  const condCounts = countBy(without("cond"), (p) => p.condition);
  const forPrice = without("price");
  const saleCount = without("sale").filter((p) => discount(p) > 0).length;

  const state: Patch = {
    q,
    sort: sort === defaultSort ? undefined : sort,
    min: min?.toString(),
    max: max?.toString(),
    brand: brands.join(",") || undefined,
    cond: conds.join(",") || undefined,
    sale: onSale ? "1" : undefined,
    stock: inStock ? "1" : undefined,
  };
  const path = category ? categoryPath(category) : "/shop";
  // `page` isn't in `state`, so every filter, sort or category change goes back to page 1.
  const href = (patch: Patch) => withQuery(path, { ...state, ...patch });

  const pageCount = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const pageParam = Number(params.get("page"));
  // Past the last page (e.g. filters left fewer results) shows the last one.
  const page = Number.isInteger(pageParam) && pageParam > 1 ? Math.min(pageParam, pageCount) : 1;
  const pageProducts = products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageHref = (n: number) => href({ page: n > 1 ? String(n) : undefined });
  // Brands differ between categories, so switching category drops the brand filter.
  const catHref = (slug: string | undefined) => withQuery(slug ? categoryPath(slug) : "/shop", { ...state, brand: undefined });
  const toggle = (values: string[], value: string) =>
    normalizeList(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]).join(",") || undefined;

  const active: { label: string; href: string }[] = [
    // The search stays on when switching category, so it needs a way out too.
    ...(q ? [{ label: `“${q}”`, href: href({ q: undefined }) }] : []),
    ...(min !== undefined || max !== undefined
      ? [{ label: priceLabel(min, max), href: href({ min: undefined, max: undefined }) }]
      : []),
    ...brands.map((b) => ({ label: b, href: href({ brand: toggle(brands, b) }) })),
    ...conds.map((c) => ({ label: conditionLabel(c), href: href({ cond: toggle(conds, c) }) })),
    ...(onSale ? [{ label: "On sale", href: href({ sale: undefined }) }] : []),
    ...(inStock ? [{ label: "In stock", href: href({ stock: undefined }) }] : []),
  ];
  /** Filters set in the sidebar: the search is listed in `active` too, but isn't one. */
  const filterCount = active.length - (q ? 1 : 0);
  const clearAll = href({ q: undefined, min: undefined, max: undefined, brand: undefined, cond: undefined, sale: undefined, stock: undefined });

  const brandOptions = Object.keys(brandCounts).sort(byName);
  const conditionOptions = sortConditions([...Object.keys(condCounts), ...conds]);
  const showCondition = Object.keys(condCounts).length > 1 || conds.length > 0;
  const bands = PRICE_BANDS.map((b) => ({
    ...b,
    count: forPrice.filter((p) => Number(p.price) >= (b.min ?? 0) && (b.max === undefined || Number(p.price) <= b.max)).length,
    selected: min === b.min && max === b.max,
  })).filter((b) => b.count > 0 || b.selected);

  return {
    q,
    sort,
    defaultSort,
    inStock,
    tree,
    current,
    group,
    min,
    max,
    brands,
    conds,
    onSale,
    products,
    brandCounts,
    condCounts,
    saleCount,
    brandOptions,
    showCondition,
    conditionOptions,
    bands,
    active,
    filterCount,
    clearAll,
    page,
    pageCount,
    pageProducts,
    pageHref,
    href,
    catHref,
    toggle,
    parsePrice: price,
  };
}
