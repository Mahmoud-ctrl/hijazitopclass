"use client";
import { categoryPath } from "@/lib/categories";
import { ArrowRight, ChevronDown, ChevronRight, LayoutGrid } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CategoryIcon } from "./icons";

export type MenuCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  count: number;
  children: { id: string; name: string; slug: string; image: string | null; count: number }[];
};

const QUICK_PICKS = [
  { label: "On sale", query: "sale=1" },
  { label: "In stock", query: "stock=1" },
  { label: "Under $100", query: "max=100" },
  { label: "Lowest price", query: "sort=price-asc" },
];

/** Desktop "All categories" mega menu: category list on the left, the hovered one previewed on the right. */
export function CategoryMenu({ categories }: { categories: MenuCategory[] }) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState(categories[0]?.id);
  const root = useRef<HTMLDivElement>(null);
  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const active = categories.find((c) => c.id === activeId) ?? categories[0];

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className={`flex h-9 items-center gap-2 rounded-full px-4 text-sm font-bold transition ${
          open ? "bg-ink-950 text-brand-400" : "bg-brand-400 text-ink-950 hover:bg-brand-300"
        }`}
      >
        <LayoutGrid className="h-4 w-4" /> All categories
        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      <div
        // Any link inside navigates, so close the menu.
        onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
        className={`absolute left-0 top-12 z-50 w-[min(60rem,calc(100vw-3rem))] origin-top-left transition duration-200 ease-out ${
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
        }`}
      >
        <div className="grid grid-cols-[17rem_1fr] overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-[0_30px_80px_-20px_rgba(10,10,11,0.35)]">
          {/* Category list */}
          <ul className="space-y-0.5 border-r border-zinc-100 bg-zinc-50/80 p-3">
            {categories.map((c) => {
              const isActive = c.id === active?.id;
              return (
                <li key={c.id}>
                  <Link
                    href={categoryPath(c.slug)}
                    onMouseEnter={() => setActiveId(c.id)}
                    onFocus={() => setActiveId(c.id)}
                    className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
                      isActive ? "bg-ink-950 text-white" : "text-zinc-700 hover:bg-white"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                        isActive ? "bg-brand-400 text-ink-950" : "bg-white text-zinc-500 ring-1 ring-zinc-200"
                      }`}
                    >
                      <CategoryIcon slug={c.slug} className="h-4 w-4" />
                    </span>
                    <span className="flex-1 truncate">{c.name}</span>
                    <ChevronRight className={`h-4 w-4 transition ${isActive ? "translate-x-0 text-brand-400" : "-translate-x-1 opacity-0"}`} />
                  </Link>
                </li>
              );
            })}
            <li className="pt-2">
              <Link
                href="/shop"
                className="flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-bold text-zinc-900 transition hover:bg-white"
              >
                Shop everything <ArrowRight className="h-4 w-4" />
              </Link>
            </li>
          </ul>

          {/* Preview of the hovered category */}
          {active && (
            <div key={active.id} className="animate-menu-in flex flex-col p-5">
              <Link
                href={categoryPath(active.slug)}
                className={`group relative flex items-end overflow-hidden rounded-2xl bg-ink-950 p-6 text-white min-h-44 flex-1`}
              >
                {active.image && (
                  <Image
                    src={active.image}
                    alt=""
                    fill
                    sizes="40rem"
                    className="object-cover opacity-70 transition duration-500 group-hover:scale-105 group-hover:opacity-80"
                  />
                )}
                <span className="absolute inset-0 bg-linear-to-t from-ink-950 via-ink-950/50 to-transparent" />
                <span className="relative flex w-full items-end justify-between gap-4">
                  <span className="min-w-0">
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">
                      {active.count > 0 ? `${active.count} ${active.count === 1 ? "product" : "products"}` : "Shop now"}
                    </span>
                    <span className="mt-1 block font-display text-3xl font-bold tracking-tight">{active.name}</span>
                    {active.description && <span className="mt-1 block max-w-md text-sm text-zinc-300">{active.description}</span>}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand-400 px-4 py-2 text-sm font-bold text-ink-950 transition group-hover:bg-brand-300">
                    Shop all <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </span>
                </span>
              </Link>

              {active.children.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Browse {active.name.toLowerCase()}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {active.children.map((k) => (
                      <Link
                        key={k.id}
                        href={categoryPath(k.slug)}
                        className="group flex items-center gap-3 rounded-2xl p-2 ring-1 ring-zinc-200 transition hover:bg-zinc-50 hover:ring-zinc-400"
                      >
                        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink-950 text-brand-400">
                          {k.image ? (
                            <Image src={k.image} alt="" fill sizes="48px" className="object-cover transition duration-300 group-hover:scale-110" />
                          ) : (
                            <CategoryIcon slug={k.slug} className="h-5 w-5" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold">{k.name}</span>
                          {k.count > 0 && <span className="block text-xs text-zinc-500">{k.count} {k.count === 1 ? "item" : "items"}</span>}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4">
                <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">Quick picks</span>
                {QUICK_PICKS.map((q) => (
                  <Link
                    key={q.label}
                    href={`${categoryPath(active.slug)}?${q.query}`}
                    className="rounded-full bg-zinc-100 px-3.5 py-1.5 text-sm font-semibold text-zinc-700 transition hover:bg-brand-400 hover:text-ink-950"
                  >
                    {q.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
