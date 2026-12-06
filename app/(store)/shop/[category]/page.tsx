import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { categoryPath, categoryWithChildren } from "@/lib/categories";
import { getShopCatalog } from "@/lib/data";
import { site } from "@/lib/site";
import { ShopSkeleton } from "../shop-skeleton";
import { ShopFromUrl, ShopView } from "../shop-view";

/**
 * /shop/<category>: one prerendered, indexable page per category, cached under
 * the `catalog` tag. Filters in the query string (?brand=...&sort=...) are
 * applied in the browser, as on /shop, so they never run a function; those
 * URLs are noindex (next.config.ts) and disallowed in robots.txt.
 *
 * Categories added after a build are rendered on their first visit and cached.
 */
export async function generateStaticParams() {
  const { categories } = await getShopCatalog();
  // Cache Components needs at least one param; the placeholder is a 404.
  return categories.length ? categories.map((c) => ({ category: c.slug })) : [{ category: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/shop/[category]">): Promise<Metadata> {
  const { category } = await params;
  const { categories } = await getShopCatalog();
  const current = categories.find((c) => c.slug === category);
  if (!current) return { title: "Category not found" };
  return {
    title: current.name,
    description: current.description ?? `Shop ${current.name.toLowerCase()} at ${site.fullName}. ${site.tagline}`,
    alternates: { canonical: categoryPath(current.slug) },
  };
}

export default function CategoryPage({ params }: PageProps<"/shop/[category]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Suspense fallback={<ShopSkeleton />}>
        <CategoryShop params={params} />
      </Suspense>
    </div>
  );
}

async function CategoryShop({ params }: Pick<PageProps<"/shop/[category]">, "params">) {
  const { category } = await params;
  const { products, categories } = await getShopCatalog();
  const current = categories.find((c) => c.slug === category);
  if (!current) notFound();

  // Only this category's products (and its subcategories'): the page stays small
  // and its HTML lists exactly what the category holds.
  const ids = new Set(categoryWithChildren(categories, current.id));
  const inCategory = products.filter((p) => p.category_id !== null && ids.has(p.category_id));

  return (
    // The prerendered HTML is the unfiltered category, so every product link is in it for crawlers.
    <Suspense fallback={<ShopView products={inCategory} categories={categories} category={category} search="" />}>
      <ShopFromUrl products={inCategory} categories={categories} category={category} />
    </Suspense>
  );
}
