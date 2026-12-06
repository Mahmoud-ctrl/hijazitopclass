import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { categoryPath, type CategoryNode } from "@/lib/categories";
import { categoryImage } from "@/lib/images";
import { CategoryIcon } from "../icons";

/**
 * Home page "Shop by category". The first two categories (admin order) are
 * featured large; the rest share one evenly filled row below, so the grid never
 * ends with a gap however many categories there are.
 */
export function CategoryShowcase({ tree, counts }: { tree: CategoryNode[]; counts: Record<string, number> }) {
  const featured = tree.slice(0, 2);
  const rest = tree.slice(2);
  const total = (c: CategoryNode) => [c, ...c.children].reduce((n, k) => n + (counts[k.id] ?? 0), 0);

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className={`grid gap-3 sm:gap-4 ${featured.length > 1 ? "md:grid-cols-2" : ""}`}>
        {featured.map((c) => (
          <CategoryCard key={c.id} category={c} count={total(c)} big />
        ))}
      </div>
      {rest.length > 0 && (
        <div className="flex flex-wrap gap-3 sm:gap-4">
          {rest.map((c) => (
            <CategoryCard key={c.id} category={c} count={total(c)} />
          ))}
        </div>
      )}
    </div>
  );
}

function CategoryCard({ category: c, count, big }: { category: CategoryNode; count: number; big?: boolean }) {
  const img = categoryImage(c);
  const countLabel = count > 0 ? `${count} ${count === 1 ? "product" : "products"}` : "Shop now";

  return (
    <div
      className={`group relative isolate flex flex-col justify-end overflow-hidden rounded-[1.75rem] bg-ink-950 text-white ${
        big
          ? "h-80 p-6 sm:h-[26rem] sm:p-8"
          : // Grow so the last row always stretches to fill the width.
            "h-52 grow basis-[calc(50%-0.375rem)] p-4 sm:h-60 sm:basis-[calc(33.333%-0.75rem)] sm:p-5 lg:basis-[calc(20%-0.8rem)]"
      }`}
    >
      {img ? (
        <Image
          src={img}
          alt=""
          fill
          sizes={big ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"}
          className="-z-20 object-cover transition duration-700 group-hover:scale-105"
        />
      ) : (
        <CategoryIcon slug={c.slug} className="absolute right-6 top-6 -z-20 h-1/2 w-1/2 text-white/10" strokeWidth={1} />
      )}
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink-950 via-ink-950/45 to-ink-950/5" aria-hidden />

      {/* The whole card links to the category; subcategory chips sit above this link. */}
      <Link href={categoryPath(c.slug)} className="absolute inset-0 z-0" aria-label={`Shop ${c.name}`} />

      <span
        className={`pointer-events-none absolute flex items-center justify-center rounded-full bg-ink-950/50 transition group-hover:bg-brand-400 lg:bg-white/15 lg:backdrop-blur lg:group-hover:bg-brand-400 group-hover:text-ink-950 ${
          big ? "right-5 top-5 h-11 w-11" : "right-3 top-3 h-9 w-9"
        }`}
      >
        <ArrowUpRight className={big ? "h-5 w-5" : "h-4 w-4"} />
      </span>

      <div className="pointer-events-none">
        <p className={`font-extrabold uppercase tracking-[0.2em] text-brand-400 ${big ? "text-[11px]" : "text-[10px]"}`}>{countLabel}</p>
        <p className={`mt-1.5 font-display font-bold leading-tight ${big ? "text-3xl sm:text-4xl" : "text-base sm:text-lg"}`}>{c.name}</p>
        {big && c.description && <p className="mt-1.5 max-w-md text-sm text-zinc-300">{c.description}</p>}
      </div>

      {big && c.children.length > 0 && (
        <div className="relative z-10 mt-5 flex flex-wrap gap-2">
          {c.children.map((k) => (
            <Link
              key={k.id}
              href={categoryPath(k.slug)}
              className="flex items-center gap-1.5 rounded-full bg-ink-950/50 px-3.5 py-2 text-xs font-bold ring-1 ring-white/15 transition lg:bg-white/10 lg:ring-0 lg:backdrop-blur lg:hover:bg-brand-400 hover:bg-brand-400 hover:text-ink-950"
            >
              <CategoryIcon slug={k.slug} className="h-3.5 w-3.5" /> {k.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
