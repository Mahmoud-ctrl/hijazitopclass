import { Check, X } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { CategoryIcon } from "@/components/store/icons";
import { ProductGrid } from "@/components/store/product-card";
import { categoryTree, categoryWithChildren } from "@/lib/categories";
import { getCategories, getProducts, type ProductSort } from "@/lib/data";
import { discount, formatPrice as money } from "@/lib/format";
import type { Product } from "@/lib/types";
import { FiltersToggle } from "./filters-toggle";
import { SortSelect } from "./sort-select";

export const metadata: Metadata = { title: "Shop" };

const SORTS: ProductSort[] = ["newest", "price-asc", "price-desc", "name"];

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Suspense fallback={<ShopSkeleton />}>
        <ShopResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function ShopResults({ searchParams }: Pick<PageProps<"/shop">, "searchParams">) {
  const params = await searchParams;
  const category = one(params.category) || undefined;
  const q = one(params.q)?.trim() || undefined;
  const sortParam = one(params.sort) as ProductSort | undefined;
  const sort = sortParam && SORTS.includes(sortParam) ? sortParam : "newest";
  const inStock = one(params.stock) === "1";

  const categories = await getCategories();
  const tree = categoryTree(categories);
  const current = categories.find((c) => c.slug === category);
  // The group the current category belongs to (itself if it is top-level).
  const group = current ? (tree.find((t) => t.id === current.id || t.id === current.parent_id) ?? null) : null;
  // A parent category shows its subcategories' products too. An unknown slug shows nothing.
  const base =
    category && !current
      ? []
      : await getProducts({ categoryIds: current ? categoryWithChildren(categories, current.id) : undefined, q, sort, inStock });

  // Facet filters run here rather than in the query so each section can show
  // how many products each option would give.
  const min = price(one(params.min));
  const max = price(one(params.max));
  const brands = list(one(params.brand));
  const conds = list(one(params.cond)).filter((c): c is Product["condition"] => Object.hasOwn(CONDITIONS, c));
  const onSale = one(params.sale) === "1";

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

  const state: Record<string, string | undefined> = {
    category,
    q,
    sort: sort === "newest" ? undefined : sort,
    min: min?.toString(),
    max: max?.toString(),
    brand: brands.join(",") || undefined,
    cond: conds.join(",") || undefined,
    sale: onSale ? "1" : undefined,
    stock: inStock ? "1" : undefined,
  };
  const href = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    Object.entries({ ...state, ...patch }).forEach(([k, v]) => v && next.set(k, v));
    const s = next.toString();
    return s ? `/shop?${s}` : "/shop";
  };
  // Brands differ between categories, so switching category drops the brand filter.
  const catHref = (slug: string | undefined) => href({ category: slug, brand: undefined });
  const toggle = (values: string[], value: string) =>
    (values.includes(value) ? values.filter((v) => v !== value) : [...values, value]).join(",") || undefined;

  const active: { label: string; href: string }[] = [
    ...(min !== undefined || max !== undefined
      ? [{ label: priceLabel(min, max), href: href({ min: undefined, max: undefined }) }]
      : []),
    ...brands.map((b) => ({ label: b, href: href({ brand: toggle(brands, b) }) })),
    ...conds.map((c) => ({ label: CONDITIONS[c], href: href({ cond: toggle(conds, c) }) })),
    ...(onSale ? [{ label: "On sale", href: href({ sale: undefined }) }] : []),
    ...(inStock ? [{ label: "In stock", href: href({ stock: undefined }) }] : []),
  ];
  const clearAll = href({ min: undefined, max: undefined, brand: undefined, cond: undefined, sale: undefined, stock: undefined });

  const brandOptions = Object.keys(brandCounts).sort((a, b) => a.localeCompare(b));
  const showCondition = Object.keys(condCounts).length > 1 || conds.length > 0;
  const bands = PRICE_BANDS.map((b) => ({
    ...b,
    count: forPrice.filter((p) => Number(p.price) >= (b.min ?? 0) && (b.max === undefined || Number(p.price) <= b.max)).length,
    selected: min === b.min && max === b.max,
  })).filter((b) => b.count > 0 || b.selected);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="min-w-0">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Categories</h2>
        <nav className="mt-3 flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0.5 lg:overflow-visible">
          <FilterLink href={catHref(undefined)} active={!category}>
            All products
          </FilterLink>
          {tree.map((c) => (
            <div key={c.id} className="contents lg:block">
              <FilterLink href={catHref(c.slug)} active={c.slug === category}>
                <CategoryIcon slug={c.slug} className="h-4 w-4 shrink-0" /> {c.name}
              </FilterLink>
              {c.children.length > 0 && (
                <div className="ml-5 mt-0.5 hidden space-y-0.5 border-l border-zinc-200 pl-2 lg:block">
                  {c.children.map((k) => (
                    <FilterLink key={k.id} href={catHref(k.slug)} active={k.slug === category} small>
                      {k.name}
                    </FilterLink>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <FiltersToggle activeCount={active.length}>
          <FilterSection title="Price">
            <ul className="space-y-0.5">
              {bands.map((b) => (
                <li key={b.label}>
                  <CheckLink
                    href={b.selected ? href({ min: undefined, max: undefined }) : href({ min: b.min?.toString(), max: b.max?.toString() })}
                    checked={b.selected}
                    count={b.count}
                    radio
                  >
                    {b.label}
                  </CheckLink>
                </li>
              ))}
            </ul>
            <Form action="/shop" className="mt-3 flex items-center gap-2">
              {Object.entries(state).map(
                ([k, v]) => v && k !== "min" && k !== "max" && <input key={k} type="hidden" name={k} value={v} />,
              )}
              <PriceInput name="min" placeholder="Min" defaultValue={min} />
              <span className="text-zinc-400">–</span>
              <PriceInput name="max" placeholder="Max" defaultValue={max} />
              <button type="submit" className="h-9 shrink-0 rounded-lg bg-ink-950 px-3 text-sm font-semibold text-white transition hover:bg-ink-800">
                Go
              </button>
            </Form>
          </FilterSection>

          {brandOptions.length > 0 && (
            <FilterSection title="Brand">
              <ul className="max-h-64 space-y-0.5 overflow-y-auto">
                {brandOptions.map((b) => (
                  <li key={b}>
                    <CheckLink href={href({ brand: toggle(brands, b) })} checked={brands.includes(b)} count={brandCounts[b]}>
                      {b}
                    </CheckLink>
                  </li>
                ))}
              </ul>
            </FilterSection>
          )}

          {showCondition && (
            <FilterSection title="Condition">
              <ul className="space-y-0.5">
                {(Object.keys(CONDITIONS) as Product["condition"][]).map(
                  (c) =>
                    (condCounts[c] || conds.includes(c)) && (
                      <li key={c}>
                        <CheckLink href={href({ cond: toggle(conds, c) })} checked={conds.includes(c)} count={condCounts[c] ?? 0}>
                          {CONDITIONS[c]}
                        </CheckLink>
                      </li>
                    ),
                )}
              </ul>
            </FilterSection>
          )}

          <FilterSection title="Availability">
            <ul className="space-y-0.5">
              <li>
                <CheckLink href={href({ stock: inStock ? undefined : "1" })} checked={inStock}>
                  In stock only
                </CheckLink>
              </li>
              {(saleCount > 0 || onSale) && (
                <li>
                  <CheckLink href={href({ sale: onSale ? undefined : "1" })} checked={onSale} count={saleCount}>
                    On sale
                  </CheckLink>
                </li>
              )}
            </ul>
          </FilterSection>
        </FiltersToggle>
      </aside>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            {group && current && group.id !== current.id && (
              <Link href={catHref(group.slug)} className="text-sm font-semibold text-zinc-500 hover:text-zinc-900">
                {group.name} ›
              </Link>
            )}
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-4xl">{current?.name ?? (q ? `Results for “${q}”` : "All products")}</h1>
            <p className="mt-1 text-sm text-zinc-500">
              {products.length} {products.length === 1 ? "product" : "products"}
              {q && current ? ` matching “${q}”` : ""}
            </p>
          </div>
          <SortSelect value={sort} />
        </div>

        {active.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {active.map((f) => (
              <Link
                key={f.label}
                href={f.href}
                aria-label={`Remove filter: ${f.label}`}
                className="flex items-center gap-1.5 rounded-full bg-ink-950 py-1.5 pl-3.5 pr-2.5 text-sm font-semibold text-white transition hover:bg-ink-800"
              >
                {f.label} <X className="h-3.5 w-3.5" />
              </Link>
            ))}
            <Link href={clearAll} className="px-2 text-sm font-semibold text-zinc-500 underline-offset-4 hover:text-zinc-900 hover:underline">
              Clear all
            </Link>
          </div>
        )}

        {group && group.children.length > 0 && (
          <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto">
            <SubChip href={catHref(group.slug)} active={current?.id === group.id}>
              All {group.name.toLowerCase()}
            </SubChip>
            {group.children.map((k) => (
              <SubChip key={k.id} href={catHref(k.slug)} active={current?.id === k.id}>
                {k.name}
              </SubChip>
            ))}
          </div>
        )}

        <div className="mt-6">
          {products.length > 0 ? (
            <ProductGrid products={products} />
          ) : (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center">
              <p className="font-semibold">No products found</p>
              {active.length > 0 ? (
                <>
                  <p className="mt-1 text-sm text-zinc-500">No products match these filters.</p>
                  <Link href={clearAll} className="btn-dark mt-5">
                    Clear filters
                  </Link>
                </>
              ) : (
                <>
                  <p className="mt-1 text-sm text-zinc-500">Try another search or category.</p>
                  <Link href="/shop" className="btn-dark mt-5">
                    See all products
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

const CONDITIONS: Record<Product["condition"], string> = { new: "New", refurbished: "Refurbished", used: "Used" };

const PRICE_BANDS: { label: string; min?: number; max?: number }[] = [
  { label: "Under $100", max: 100 },
  { label: "$100 – $500", min: 100, max: 500 },
  { label: "$500 – $1,000", min: 500, max: 1000 },
  { label: "$1,000 – $2,000", min: 1000, max: 2000 },
  { label: "$2,000 & up", min: 2000 },
];

function price(value: string | undefined) {
  const n = Number(value);
  return value && Number.isFinite(n) && n >= 0 ? n : undefined;
}

function list(value: string | undefined) {
  return value ? [...new Set(value.split(",").map((v) => v.trim()).filter(Boolean))] : [];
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

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 border-t border-zinc-200 pt-5">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{title}</h2>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function CheckLink({
  href,
  checked,
  count,
  radio,
  children,
}: {
  href: string;
  checked: boolean;
  count?: number;
  radio?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition hover:bg-zinc-200/60 ${
        checked ? "font-semibold text-zinc-900" : "text-zinc-600"
      }`}
    >
      <span
        aria-hidden
        className={`flex h-4 w-4 shrink-0 items-center justify-center border transition ${radio ? "rounded-full" : "rounded"} ${
          checked ? "border-ink-950 bg-ink-950 text-white" : "border-zinc-300 bg-white"
        }`}
      >
        {checked && (radio ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : <Check className="h-3 w-3" strokeWidth={3} />)}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {count !== undefined && <span className="text-xs tabular-nums text-zinc-400">{count}</span>}
    </Link>
  );
}

function PriceInput({ name, placeholder, defaultValue }: { name: string; placeholder: string; defaultValue?: number }) {
  return (
    <input
      type="number"
      name={name}
      min={0}
      step="any"
      inputMode="decimal"
      placeholder={placeholder}
      aria-label={`${placeholder} price`}
      defaultValue={defaultValue}
      className="h-9 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-2.5 text-sm outline-none focus:border-brand-500"
    />
  );
}

function SubChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${
        active ? "bg-brand-400 text-ink-950" : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:ring-zinc-400"
      }`}
    >
      {children}
    </Link>
  );
}

function FilterLink({ href, active, small, children }: { href: string; active: boolean; small?: boolean; children: React.ReactNode }) {
  if (small) {
    return (
      <Link
        href={href}
        className={`block rounded-full px-3 py-1.5 text-[13px] font-semibold transition ${
          active ? "bg-ink-950 text-white" : "text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900"
        }`}
      >
        {children}
      </Link>
    );
  }
  return (
    <Link
      href={href}
      className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
        active ? "bg-ink-950 text-white" : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:ring-zinc-400 lg:bg-transparent lg:ring-0 lg:hover:bg-zinc-200/60"
      }`}
    >
      {children}
    </Link>
  );
}

function ShopSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
      <div className="hidden space-y-2 lg:block">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-9 animate-pulse rounded-lg bg-zinc-200/70" />
        ))}
      </div>
      <div>
        <div className="h-9 w-56 animate-pulse rounded-lg bg-zinc-200/70" />
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-zinc-200/70" />
          ))}
        </div>
      </div>
    </div>
  );
}
