import { categoryPath } from "@/lib/categories";
import { ChevronRight, PackageCheck, Truck, Wrench } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/json-ld";
import { ProductGrid } from "@/components/store/product-card";
import { conditionLabel } from "@/lib/conditions";
import { getCatalogIndex, getProductBySlug, getRelatedProducts } from "@/lib/data";
import { needsDeposit } from "@/lib/deposit";
import { formatPrice } from "@/lib/format";
import { site, whatsappLink } from "@/lib/site";
import { productJsonLd } from "@/lib/structured-data";
import { Gallery } from "./gallery";
import { Purchase } from "./purchase";
import { ShareButton } from "./share-button";
import { isInStock, tracksStock } from "@/lib/stock";
import { SpecsTable } from "@/components/store/specs-table";

/**
 * Every visible product is prerendered at build time. Its data is cached under
 * the `catalog` tag, so admin edits (updateTag("catalog")) refresh these pages;
 * products added after a build are rendered on their first visit and cached.
 */
export async function generateStaticParams() {
  const { products } = await getCatalogIndex();
  // Cache Components needs at least one param; the placeholder is a 404.
  return products.length ? products.map((p) => ({ slug: p.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.description?.slice(0, 160) ?? undefined,
    alternates: { canonical: `/products/${product.slug}` },
    // Shared product links show the product photo, name and price. Without a
    // photo, the site-wide preview from app/opengraph-image.tsx is used.
    openGraph: product.images[0]
      ? {
          type: "website",
          siteName: site.fullName,
          title: `${product.name} · ${formatPrice(product.price)}`,
          description: product.description?.slice(0, 160) ?? site.description,
          images: [{ url: product.images[0], alt: product.name }],
        }
      : undefined,
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductDetails params={params} />
      </Suspense>
    </div>
  );
}

async function ProductDetails({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const related = await getRelatedProducts(product);
  const onSale = product.compare_at_price && Number(product.compare_at_price) > Number(product.price);
  const ask = whatsappLink(`Hi Top Class, I'm interested in: ${product.name}`);

  return (
    <>
      <JsonLd data={productJsonLd(product)} />
      <nav className="flex flex-wrap items-center gap-1 text-sm text-zinc-500">
        <Link href="/shop" className="hover:text-zinc-900">Shop</Link>
        {product.category && (
          <>
            <ChevronRight className="h-4 w-4" />
            <Link href={categoryPath(product.category.slug)} className="hover:text-zinc-900">
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-4 w-4" />
        <span className="line-clamp-1 text-zinc-900">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <Gallery images={product.images} name={product.name} categorySlug={product.category?.slug} />

        <div>
          {product.brand && <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">{product.brand}</p>}
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">{product.name}</h1>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="font-display text-3xl font-bold">{formatPrice(product.price)}</p>
            {onSale && <p className="text-lg text-zinc-400 line-through">{formatPrice(product.compare_at_price)}</p>}
            {product.condition !== "new" && (
              <span className="rounded-md bg-ink-900 px-2 py-1 text-xs font-medium text-white">{conditionLabel(product.condition)}</span>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <p className={`text-sm font-medium ${isInStock(product) ? "text-green-700" : "text-red-600"}`}>
              {!tracksStock(product) || product.stock > 5 ? "In stock" : product.stock > 0 ? `Only ${product.stock} left` : "Out of stock"}
            </p>
            <ShareButton name={product.name} slug={product.slug} />
          </div>

          <div className="mt-5">
            <Purchase product={product} askLink={ask} />
          </div>

          <ul className="mt-8 grid gap-3 rounded-2xl border border-zinc-200 bg-white p-5 text-sm text-zinc-700 sm:grid-cols-3">
            <li className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand-500" /> {needsDeposit(product) ? "Deposit, rest on delivery" : "Cash on delivery"}</li>
            <li className="flex items-center gap-2"><PackageCheck className="h-4 w-4 text-brand-500" /> Checked before shipping</li>
            <li className="flex items-center gap-2"><Wrench className="h-4 w-4 text-brand-500" /> In-store support</li>
          </ul>

          {product.specs?.length > 0 && (
            <div className="mt-8">
              <h2 className="font-display text-lg font-semibold">Specifications</h2>
              <SpecsTable specs={product.specs} className="mt-3" />
            </div>
          )}
        </div>
      </div>

      {product.description && <Description text={product.description} />}

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold tracking-tight">You may also like</h2>
          <div className="mt-6">
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </>
  );
}

/** Full width below the photos; long text flows into two columns on desktop. */
function Description({ text }: { text: string }) {
  // One paragraph per blank-line block, so a "Label / value" pair isn't split between columns.
  const blocks = text.trim().split(/\r?\n\s*\r?\n/);
  const long = text.length > 600 || text.split("\n").length > 12;
  return (
    <section className="mt-10 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-8">
      <h2 className="font-display text-lg font-semibold">Description</h2>
      <div className={`mt-4 text-sm leading-relaxed text-zinc-700 ${long ? "gap-12 lg:columns-2" : "max-w-3xl"}`}>
        {blocks.map((block, i) => (
          <p key={i} className="mb-4 whitespace-pre-line last:mb-0">{block}</p>
        ))}
      </div>
    </section>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div className="aspect-square animate-pulse rounded-3xl bg-zinc-200/70" />
      <div className="space-y-4">
        <div className="h-4 w-24 animate-pulse rounded bg-zinc-200/70" />
        <div className="h-10 w-3/4 animate-pulse rounded bg-zinc-200/70" />
        <div className="h-8 w-32 animate-pulse rounded bg-zinc-200/70" />
        <div className="h-12 w-48 animate-pulse rounded-lg bg-zinc-200/70" />
      </div>
    </div>
  );
}
