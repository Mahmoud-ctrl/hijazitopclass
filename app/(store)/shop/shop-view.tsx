"use client";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { CategoryIcon } from "@/components/store/icons";
import { ProductGrid } from "@/components/store/product-card";
import { categoryPath } from "@/lib/categories";
import type { Category, Product } from "@/lib/types";
import { FiltersToggle } from "./filters-toggle";
import { CONDITIONS, MULTI_VALUE_PARAMS, normalizeList, PAGE_SIZE, shopState } from "./shop-state";
import { SortSelect } from "./sort-select";

/** `category` is the slug of a /shop/<category> page; undefined on /shop. */
type CatalogProps = { products: Product[]; categories: Category[]; category?: string };

/**
 * /shop or /shop/<category> with the filters from the current URL. Filtering
 * happens here in the browser: a filter change only rewrites the URL
 * (window.history.pushState), so it never asks the server for anything and
 * Back undoes it, as links did.
 */
export function ShopFromUrl(props: CatalogProps) {
  const search = useSearchParams().toString();

  // Brands/conditions in another order (or repeated) mean the same filter: show one URL for it.
  // `category` is left over from a redirected /shop?category=... link: the path says it now.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let changed = params.has("category");
    params.delete("category");
    for (const key of MULTI_VALUE_PARAMS) {
      const value = params.get(key);
      if (value === null) continue;
      const normalized = normalizeList(value.split(",")).join(",");
      if (normalized === value) continue;
      changed = true;
      if (normalized) params.set(key, normalized);
      else params.delete(key);
    }
    if (changed) {
      const s = params.toString();
      window.history.replaceState(null, "", s ? `${window.location.pathname}?${s}` : window.location.pathname);
    }
  }, [search]);

  return <ShopView {...props} search={search} />;
}

export function ShopView({ products: all, categories, category, search }: CatalogProps & { search: string }) {
  const m = useMemo(() => shopState(all, categories, new URLSearchParams(search), category), [all, categories, search, category]);
  const router = useRouter();

  /** Show another filter combination of this page without a server round trip. */
  const go = (href: string) => window.history.pushState(null, "", href);
  /** Another category is another (static) page; keep the current filters except brand. */
  const goCategory = (slug: string | undefined) => router.push(m.catHref(slug));

  const { tree, current, group, q, products, active, clearAll, href, toggle } = m;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="min-w-0">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Categories</h2>
        <nav className="mt-3 flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-0.5 lg:overflow-visible">
          <FilterLink slug={undefined} onSelect={goCategory} active={!category}>
            All products
          </FilterLink>
          {tree.map((c) => (
            <div key={c.id} className="contents lg:block">
              <FilterLink slug={c.slug} onSelect={goCategory} active={c.slug === category}>
                <CategoryIcon slug={c.slug} className="h-4 w-4 shrink-0" /> {c.name}
              </FilterLink>
              {c.children.length > 0 && (
                <div className="ml-5 mt-0.5 hidden space-y-0.5 border-l border-zinc-200 pl-2 lg:block">
                  {c.children.map((k) => (
                    <FilterLink key={k.id} slug={k.slug} onSelect={goCategory} active={k.slug === category} small>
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
              {m.bands.map((b) => (
                <li key={b.label}>
                  <CheckButton
                    onClick={() =>
                      go(b.selected ? href({ min: undefined, max: undefined }) : href({ min: b.min?.toString(), max: b.max?.toString() }))
                    }
                    checked={b.selected}
                    count={b.count}
                    radio
                  >
                    {b.label}
                  </CheckButton>
                </li>
              ))}
            </ul>
            <form
              key={`${m.min}-${m.max}`}
              className="mt-3 flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                go(
                  href({
                    min: m.parsePrice(form.get("min")?.toString())?.toString(),
                    max: m.parsePrice(form.get("max")?.toString())?.toString(),
                  }),
                );
              }}
            >
              <PriceInput name="min" placeholder="Min" defaultValue={m.min} />
              <span className="text-zinc-400">–</span>
              <PriceInput name="max" placeholder="Max" defaultValue={m.max} />
              <button type="submit" className="h-9 shrink-0 cursor-pointer rounded-lg bg-ink-950 px-3 text-sm font-semibold text-white transition hover:bg-ink-800">
                Go
              </button>
            </form>
          </FilterSection>

          {m.brandOptions.length > 0 && (
            <FilterSection title="Brand">
              <ul className="max-h-64 space-y-0.5 overflow-y-auto">
                {m.brandOptions.map((b) => (
                  <li key={b}>
                    <CheckButton onClick={() => go(href({ brand: toggle(m.brands, b) }))} checked={m.brands.includes(b)} count={m.brandCounts[b]}>
                      {b}
                    </CheckButton>
                  </li>
                ))}
              </ul>
            </FilterSection>
          )}

          {m.showCondition && (
            <FilterSection title="Condition">
              <ul className="space-y-0.5">
                {(Object.keys(CONDITIONS) as Product["condition"][]).map(
                  (c) =>
                    (m.condCounts[c] || m.conds.includes(c)) && (
                      <li key={c}>
                        <CheckButton onClick={() => go(href({ cond: toggle(m.conds, c) }))} checked={m.conds.includes(c)} count={m.condCounts[c] ?? 0}>
                          {CONDITIONS[c]}
                        </CheckButton>
                      </li>
                    ),
                )}
              </ul>
            </FilterSection>
          )}

          <FilterSection title="Availability">
            <ul className="space-y-0.5">
              <li>
                <CheckButton onClick={() => go(href({ stock: m.inStock ? undefined : "1" }))} checked={m.inStock}>
                  In stock only
                </CheckButton>
              </li>
              {(m.saleCount > 0 || m.onSale) && (
                <li>
                  <CheckButton onClick={() => go(href({ sale: m.onSale ? undefined : "1" }))} checked={m.onSale} count={m.saleCount}>
                    On sale
                  </CheckButton>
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
              <CategoryAnchor slug={group.slug} onSelect={goCategory} className="text-sm font-semibold text-zinc-500 hover:text-zinc-900">
                {group.name} ›
              </CategoryAnchor>
            )}
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-4xl">{current?.name ?? (q ? `Results for “${q}”` : "All products")}</h1>
            <p className="mt-1 text-sm text-zinc-500">
              {products.length} {products.length === 1 ? "product" : "products"}
              {q && current ? ` matching “${q}”` : ""}
            </p>
          </div>
          <SortSelect value={m.sort} onChange={(sort) => go(href({ sort: sort === "newest" ? undefined : sort }))} />
        </div>

        {active.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {active.map((f) => (
              <button
                type="button"
                key={f.label}
                onClick={() => go(f.href)}
                aria-label={`Remove filter: ${f.label}`}
                className="flex cursor-pointer items-center gap-1.5 rounded-full bg-ink-950 py-1.5 pl-3.5 pr-2.5 text-sm font-semibold text-white transition hover:bg-ink-800"
              >
                {f.label} <X className="h-3.5 w-3.5" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => go(clearAll)}
              className="cursor-pointer px-2 text-sm font-semibold text-zinc-500 underline-offset-4 hover:text-zinc-900 hover:underline"
            >
              Clear all
            </button>
          </div>
        )}

        {group && group.children.length > 0 && (
          <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto">
            <SubChip slug={group.slug} onSelect={goCategory} active={current?.id === group.id}>
              All {group.name.toLowerCase()}
            </SubChip>
            {group.children.map((k) => (
              <SubChip key={k.id} slug={k.slug} onSelect={goCategory} active={current?.id === k.id}>
                {k.name}
              </SubChip>
            ))}
          </div>
        )}

        <div className="mt-6">
          {products.length > 0 ? (
            <>
              <ProductGrid products={m.pageProducts} />
              {m.pageCount > 1 && (
                <Pagination
                  page={m.page}
                  pageCount={m.pageCount}
                  total={products.length}
                  onPage={(n) => {
                    go(m.pageHref(n));
                    window.scrollTo({ top: 0 });
                  }}
                />
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center">
              <p className="font-semibold">No products found</p>
              {active.length > 0 ? (
                <>
                  <p className="mt-1 text-sm text-zinc-500">No products match these filters.</p>
                  <button type="button" onClick={() => go(clearAll)} className="btn-dark mt-5">
                    Clear filters
                  </button>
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

/** Page numbers to show: the first, the last and two either side of the current page. */
function pageList(page: number, pageCount: number): (number | "gap")[] {
  const shown = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pageCount])]
    .filter((n) => n >= 1 && n <= pageCount)
    .sort((a, b) => a - b);
  return shown.flatMap((n, i) => (i > 0 && n - shown[i - 1] > 1 ? ["gap" as const, n] : [n]));
}

/**
 * Buttons rather than links, like the filters: pages change in the browser
 * (no request), and crawlers aren't handed a URL per page.
 */
function Pagination({
  page,
  pageCount,
  total,
  onPage,
}: {
  page: number;
  pageCount: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const step = "flex h-10 cursor-pointer items-center gap-1 rounded-full px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";
  const idle = "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:ring-zinc-400";
  const first = (page - 1) * PAGE_SIZE + 1;

  return (
    <nav aria-label="Pages" className="mt-10 flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button type="button" onClick={() => onPage(page - 1)} disabled={page === 1} className={`${step} ${idle} disabled:hover:ring-zinc-200`}>
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Previous</span>
          <span className="sr-only sm:hidden">Previous page</span>
        </button>
        {pageList(page, pageCount).map((n, i) =>
          n === "gap" ? (
            <span key={`gap-${i}`} aria-hidden className="px-1 text-sm text-zinc-400">
              …
            </span>
          ) : (
            <button
              type="button"
              key={n}
              onClick={() => onPage(n)}
              aria-label={`Page ${n}`}
              aria-current={n === page ? "page" : undefined}
              className={`h-10 min-w-10 cursor-pointer rounded-full px-3 text-sm font-bold tabular-nums transition ${
                n === page ? "bg-ink-950 text-white" : idle
              }`}
            >
              {n}
            </button>
          ),
        )}
        <button type="button" onClick={() => onPage(page + 1)} disabled={page === pageCount} className={`${step} ${idle} disabled:hover:ring-zinc-200`}>
          <span className="hidden sm:inline">Next</span>
          <span className="sr-only sm:hidden">Next page</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <p className="text-sm text-zinc-500">
        Showing {first}–{Math.min(page * PAGE_SIZE, total)} of {total}
      </p>
    </nav>
  );
}

/** A plain left click, not one meant to open the link in a new tab or window. */
function plainClick(e: React.MouseEvent) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/**
 * A link to a category page. Its href is the plain category page (what
 * crawlers and new tabs get); a plain click also carries the current filters
 * over, as switching category always did.
 */
function CategoryAnchor({
  slug,
  onSelect,
  className,
  children,
}: {
  slug: string | undefined;
  onSelect: (slug: string | undefined) => void;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={slug ? categoryPath(slug) : "/shop"}
      onClick={(e) => {
        if (!plainClick(e)) return;
        e.preventDefault();
        onSelect(slug);
      }}
      className={className}
    >
      {children}
    </Link>
  );
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 border-t border-zinc-200 pt-5">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{title}</h2>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function CheckButton({
  onClick,
  checked,
  count,
  radio,
  children,
}: {
  onClick: () => void;
  checked: boolean;
  count?: number;
  radio?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role={radio ? "radio" : "checkbox"}
      aria-checked={checked}
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-zinc-200/60 ${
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
    </button>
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

type CategoryLinkProps = {
  slug: string | undefined;
  onSelect: (slug: string | undefined) => void;
  active: boolean;
  children: React.ReactNode;
};

function SubChip({ active, ...props }: CategoryLinkProps) {
  return (
    <CategoryAnchor
      {...props}
      className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${
        active ? "bg-brand-400 text-ink-950" : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:ring-zinc-400"
      }`}
    />
  );
}

function FilterLink({ active, small, ...props }: CategoryLinkProps & { small?: boolean }) {
  if (small) {
    return (
      <CategoryAnchor
        {...props}
        className={`block rounded-full px-3 py-1.5 text-[13px] font-semibold transition ${
          active ? "bg-ink-950 text-white" : "text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900"
        }`}
      />
    );
  }
  return (
    <CategoryAnchor
      {...props}
      className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
        active ? "bg-ink-950 text-white" : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:ring-zinc-400 lg:bg-transparent lg:ring-0 lg:hover:bg-zinc-200/60"
      }`}
    />
  );
}
