import { ChevronRight, PackageCheck, Truck, Wrench } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/json-ld";
import { ProductGrid } from "@/components/store/product-card";
import { getProductBySlug, getRelatedProducts } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { site, whatsappLink } from "@/lib/site";
import { productJsonLd } from "@/lib/structured-data";
import { Gallery } from "./gallery";
import { Purchase } from "./purchase";
import { isInStock, tracksStock } from "@/lib/stock";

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
            <Link href={`/shop?category=${product.category.slug}`} className="hover:text-zinc-900">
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
              <span className="rounded-md bg-ink-900 px-2 py-1 text-xs font-medium capitalize text-white">{product.condition}</span>
            )}
          </div>

          <p className={`mt-3 text-sm font-medium ${isInStock(product) ? "text-green-700" : "text-red-600"}`}>
            {!tracksStock(product) || product.stock > 5 ? "In stock" : product.stock > 0 ? `Only ${product.stock} left` : "Out of stock"}
          </p>

          <div className="mt-6">
            <Purchase product={product} askLink={ask} />
          </div>

          <ul className="mt-8 grid gap-3 rounded-2xl border border-zinc-200 bg-white p-5 text-sm text-zinc-700 sm:grid-cols-3">
            <li className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand-500" /> Cash on delivery</li>
            <li className="flex items-center gap-2"><PackageCheck className="h-4 w-4 text-brand-500" /> Checked before shipping</li>
            <li className="flex items-center gap-2"><Wrench className="h-4 w-4 text-brand-500" /> In-store support</li>
          </ul>

          {product.description && (
            <div className="mt-8">
              <h2 className="font-display text-lg font-semibold">Description</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-700">{product.description}</p>
            </div>
          )}

          {product.specs?.length > 0 && (
            <div className="mt-8">
              <h2 className="font-display text-lg font-semibold">Specifications</h2>
              <dl className="mt-3 divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white text-sm">
                {product.specs.map((s, i) => (
                  <div key={i} className="grid grid-cols-3 gap-4 px-4 py-2.5">
                    <dt className="font-medium text-zinc-500">{s.label}</dt>
                    <dd className="col-span-2 text-zinc-900">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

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
