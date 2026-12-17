"use client";
import { categoryPath } from "@/lib/categories";
import { ArrowRight, Clock, Loader2, Search, TrendingUp, X } from "lucide-react";
import Form from "next/form";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import { NO_SUGGESTIONS as EMPTY, queryWords, suggest, type SearchIndex } from "@/lib/search";
import { CategoryIcon } from "./icons";

const POPULAR = ["Gaming laptop", "RTX", "Gaming headset", "Gaming monitor", "Mechanical keyboard", "Router"];
const RECENT_KEY = "tc-recent-searches";

/**
 * The catalog the suggestions are searched in. It's a prerendered file, fetched
 * once per page load (when the box is first focused), so typing never makes a
 * request.
 */
let searchIndex: Promise<SearchIndex> | null = null;
function loadSearchIndex() {
  searchIndex ??= fetch("/search-index.json")
    .then((res) => {
      if (!res.ok) throw new Error(`search index: ${res.status}`);
      return res.json() as Promise<SearchIndex>;
    })
    .catch((error) => {
      searchIndex = null; // try again next time
      throw error;
    });
  return searchIndex;
}

type Option = { key: string; href: string; label: string };

function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((s) => typeof s === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecent(q: string) {
  try {
    const next = [q, ...readRecent().filter((s) => s.toLowerCase() !== q.toLowerCase())].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {}
}

const shopHref = (q: string) => `/shop?q=${encodeURIComponent(q)}`;

/** Bold the start of every word in `text` that matches a word of the query. */
function Highlight({ text, query }: { text: string; query: string }) {
  const words = queryWords(query);
  return (
    <>
      {text.split(/([\p{L}\p{N}]+)/u).map((part, i) => {
        const n = Math.max(0, ...words.filter((w) => part.toLowerCase().startsWith(w)).map((w) => w.length));
        return n ? (
          <Fragment key={i}>
            <mark className="bg-transparent font-bold text-zinc-950">{part.slice(0, n)}</mark>
            {part.slice(n)}
          </Fragment>
        ) : (
          part
        );
      })}
    </>
  );
}

export function SearchBox({
  className = "",
  placeholder = "Search laptops, graphics cards, monitors…",
}: {
  className?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);

  const query = q.trim();
  const typing = query.length >= 2;
  const loading = typing && !index;

  const loadIndex = () => {
    if (!index) loadSearchIndex().then(setIndex, () => {});
  };

  // Suggestions are worked out locally, as you type.
  const shown = useMemo(() => (typing && index ? suggest(index, query) : EMPTY), [typing, index, query]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  // Everything the arrow keys can move through, in display order.
  const options: Option[] = typing
    ? [
        ...shown.categories.map((c) => ({ key: `c-${c.slug}`, href: categoryPath(c.slug), label: c.name })),
        ...shown.products.map((p) => ({ key: `p-${p.slug}`, href: `/products/${p.slug}`, label: p.name })),
        // Only a category matched (e.g. "memory", still empty): a search would find nothing, so go to the category.
        shown.total === 0 && shown.categories[0] && !loading
          ? { key: "all-cat", href: categoryPath(shown.categories[0].slug), label: shown.categories[0].name }
          : { key: "all", href: shopHref(query), label: query },
      ]
    : [...recent, ...POPULAR.filter((p) => !recent.some((r) => r.toLowerCase() === p.toLowerCase()))].map((s) => ({
        key: `s-${s}`,
        href: shopHref(s),
        label: s,
      }));

  const allOpt = options[options.length - 1];

  const go = (opt: Option) => {
    if (opt.key === "all" || opt.key.startsWith("s-")) saveRecent(opt.label);
    if (opt.key.startsWith("s-")) setQ(opt.label); // show the search that's now on screen
    setOpen(false);
    setActive(-1);
    (document.activeElement as HTMLElement | null)?.blur();
    router.push(opt.href);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const dir = e.key === "ArrowDown" ? 1 : -1;
      // Cycle through the options and back to the input (-1).
      setActive((i) => {
        const next = i + dir;
        return next >= options.length ? -1 : next < -1 ? options.length - 1 : next;
      });
    }
  };

  // Keep `active` in range (-1 = the input itself) as the option list changes.
  const activeIndex = active >= options.length ? -1 : active;
  const optId = (i: number) => `${id}-opt-${i}`;
  const idx = (key: string) => options.findIndex((o) => o.key === key);
  const optProps = (key: string) => {
    const i = idx(key);
    return {
      id: optId(i),
      role: "option" as const,
      "aria-selected": i === activeIndex,
      onMouseEnter: () => setActive(i),
      onMouseDown: (e: React.MouseEvent) => e.preventDefault(), // keep focus in the input
      onClick: () => go(options[i]),
    };
  };
  const rowClass = (key: string) =>
    `flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition ${
      idx(key) === activeIndex ? "bg-brand-400/15" : ""
    }`;

  const showPanel = open && (typing || options.length > 0);

  return (
    <div ref={root} className={`relative ${className}`}>
      <Form
        action="/shop"
        onSubmit={(e) => {
          if (activeIndex >= 0) {
            e.preventDefault();
            go(options[activeIndex]);
            return;
          }
          if (query) saveRecent(query);
          setOpen(false);
          input.current?.blur();
        }}
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          ref={input}
          name="q"
          type="search"
          autoComplete="off"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(-1);
            setOpen(true);
            loadIndex();
          }}
          onFocus={() => {
            setRecent(readRecent());
            setOpen(true);
            loadIndex();
          }}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label="Search products"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={showPanel && activeIndex >= 0 ? optId(activeIndex) : undefined}
          className={`h-12 w-full rounded-full border border-zinc-200 bg-zinc-100/70 pl-11 ${q ? "pr-36" : "pr-28"} text-[15px] text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-400/20 [&::-webkit-search-cancel-button]:hidden`}
        />
        {q && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQ("");
              setActive(-1);
              input.current?.focus();
            }}
            className="absolute right-[6.25rem] top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-200 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="submit"
          className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 cursor-pointer rounded-full bg-ink-950 px-5 text-sm font-bold text-white transition hover:bg-ink-700"
        >
          Search
        </button>
      </Form>

      {showPanel && (
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label="Search suggestions"
          className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-50 max-h-[min(32rem,70vh)] overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-2 shadow-[0_30px_80px_-20px_rgba(10,10,11,0.35)]"
        >
          {!typing ? (
            <>
              {recent.length > 0 && <GroupLabel>Recent searches</GroupLabel>}
              {recent.map((s) => (
                <div key={`r-${s}`} {...optProps(`s-${s}`)} className={rowClass(`s-${s}`)}>
                  <Clock className="h-4 w-4 shrink-0 text-zinc-400" />
                  <span className="flex-1 truncate text-sm text-zinc-700">{s}</span>
                </div>
              ))}
              <GroupLabel>Popular searches</GroupLabel>
              <div className="flex flex-wrap gap-2 px-3 pb-2">
                {POPULAR.filter((p) => !recent.some((r) => r.toLowerCase() === p.toLowerCase())).map((s) => (
                  <div
                    key={s}
                    {...optProps(`s-${s}`)}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                      idx(`s-${s}`) === activeIndex ? "bg-brand-400 text-ink-950" : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    <TrendingUp className="h-3.5 w-3.5" /> {s}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              {shown.categories.length > 0 && <GroupLabel>Categories</GroupLabel>}
              {shown.categories.map((c) => (
                <div key={c.slug} {...optProps(`c-${c.slug}`)} className={rowClass(`c-${c.slug}`)}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-950 text-brand-400">
                    <CategoryIcon slug={c.slug} className="h-4 w-4" />
                  </span>
                  <span className="flex-1 truncate text-sm text-zinc-700">
                    <Highlight text={c.name} query={query} />
                    {c.parent && <span className="text-zinc-400"> in {c.parent}</span>}
                  </span>
                  <ArrowRight className="h-4 w-4 text-zinc-300" />
                </div>
              ))}

              {shown.products.length > 0 && <GroupLabel>Products</GroupLabel>}
              {shown.products.map((p) => {
                const sale = p.compare_at_price !== null && p.compare_at_price > p.price;
                return (
                  <div key={p.slug} {...optProps(`p-${p.slug}`)} className={rowClass(`p-${p.slug}`)}>
                    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-zinc-100 text-zinc-400">
                      {p.image ? (
                        <Image src={p.image} alt="" fill sizes="48px" className="object-cover" />
                      ) : (
                        <CategoryIcon slug={p.categorySlug} className="h-5 w-5" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-800">
                        <Highlight text={p.name} query={query} />
                      </span>
                      <span className="block truncate text-xs text-zinc-500">{[p.category, p.brand].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-bold text-zinc-900">{formatPrice(p.price)}</span>
                      {sale && <span className="block text-xs text-zinc-400 line-through">{formatPrice(p.compare_at_price)}</span>}
                    </span>
                  </div>
                );
              })}

              {!loading && shown.products.length === 0 && shown.categories.length === 0 && (
                <p className="px-3 py-6 text-center text-sm text-zinc-500">
                  No matches for “{query}”. Try a brand or a part, like “RTX” or “mouse”.
                </p>
              )}

              <div
                {...optProps(allOpt.key)}
                className={`mt-1 flex cursor-pointer items-center justify-between gap-3 rounded-xl border-t border-zinc-100 px-3 py-3 text-sm font-semibold transition ${
                  idx(allOpt.key) === activeIndex ? "bg-brand-400/15" : ""
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-zinc-400" /> : <Search className="h-4 w-4 shrink-0 text-zinc-400" />}
                  <span className="truncate">
                    {allOpt.key === "all-cat"
                      ? `See all in ${allOpt.label}`
                      : shown.total > 0 && !loading
                        ? `See all ${shown.total} results for “${query}”`
                        : `Search for “${query}”`}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{children}</p>;
}
