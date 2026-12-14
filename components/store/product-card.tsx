import Link from "next/link";
import { conditionLabel } from "@/lib/conditions";
import { discount, formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { AddToCart } from "./add-to-cart";
import { ProductImage } from "./product-image";
import { isInStock } from "@/lib/stock";

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const off = discount(product);
  const soldOut = !isInStock(product);

  return (
    <article className="group relative flex flex-col rounded-[1.75rem] bg-white p-2 text-zinc-900 ring-1 ring-zinc-200/70 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgb(0_0_0/0.25)] hover:ring-zinc-300">
      <Link href={`/products/${product.slug}`} className="relative aspect-square overflow-hidden rounded-[1.35rem] bg-zinc-100">
        <div className="absolute inset-0 transition duration-500 group-hover:scale-105">
          <ProductImage
            src={product.images?.[0]}
            alt={product.name}
            categorySlug={product.category?.slug}
            priority={priority}
            sizes="(min-width: 1280px) 280px, (min-width: 768px) 30vw, 50vw"
          />
        </div>
        <div className="absolute inset-x-2.5 top-2.5 flex flex-col items-start gap-1">
          {off > 0 && <span className="rounded-full bg-brand-400 px-2.5 py-1 text-[11px] font-extrabold text-ink-950">-{off}%</span>}
          {product.condition !== "new" && (
            <span className="max-w-full truncate rounded-full bg-ink-950 px-2.5 py-1 text-[11px] font-bold text-white">
              {conditionLabel(product.condition)}
            </span>
          )}
        </div>
        {soldOut && (
          <span className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-white py-1.5 text-center text-xs font-bold text-zinc-700">
            Out of stock
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-2 pb-2 pt-3.5 sm:px-2.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
          {[product.category?.name, product.brand].filter(Boolean).join(" · ") || "Top Class"}
        </p>
        <Link href={`/products/${product.slug}`} className="mt-1.5 line-clamp-2 min-h-[2lh] text-[15px] font-bold leading-snug text-zinc-900 hover:underline">
          {product.name}
        </Link>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-1.5 gap-y-2 pt-4 sm:gap-x-2">
          <div className="min-w-0 leading-tight">
            {off > 0 && <p className="text-xs font-semibold text-zinc-400 line-through">{formatPrice(product.compare_at_price)}</p>}
            <p className="whitespace-nowrap font-display text-[15px] font-bold tabular-nums tracking-tight sm:text-lg">{formatPrice(product.price)}</p>
          </div>
          <AddToCart product={product} compact />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 4} />
      ))}
    </div>
  );
}
