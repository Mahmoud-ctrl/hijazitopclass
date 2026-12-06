import type { Metadata } from "next";
import { Suspense } from "react";
import { getShopCatalog } from "@/lib/data";
import { ShopFromUrl, ShopView } from "./shop-view";

// One canonical page for every filter combination. Filtered URLs also get
// `X-Robots-Tag: noindex, follow` from next.config.ts: reading searchParams
// here (or in generateMetadata) would render /shop on every request again.
export const metadata: Metadata = { title: "Shop", alternates: { canonical: "/shop" } };

/**
 * /shop is a single prerendered page, cached under the `catalog` tag like the
 * rest of the store. It never reads searchParams on the server: the filters in
 * the URL are applied in the browser (ShopFromUrl), so no filter combination
 * runs a function or queries Supabase.
 */
export default async function ShopPage() {
  const { products, categories } = await getShopCatalog();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* The prerendered HTML is the unfiltered catalog, so every product link is in it for crawlers. */}
      <Suspense fallback={<ShopView products={products} categories={categories} search="" />}>
        <ShopFromUrl products={products} categories={categories} />
      </Suspense>
    </div>
  );
}
