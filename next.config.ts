import type { NextConfig } from "next";

/** Query params that make /shop or /shop/<category> a filtered view (see app/(store)/shop/shop-state.ts). */
const SHOP_FILTER_PARAMS = ["category", "q", "sort", "min", "max", "brand", "cond", "sale", "stock", "page"];

const nextConfig: NextConfig = {
  // Old category links (/shop?category=x) moved to static pages (/shop/x). The
  // other query params carry over; the page drops the leftover `category`.
  async redirects() {
    return [
      {
        source: "/shop",
        has: [{ type: "query", key: "category", value: "(?<slug>[a-z0-9-]+)" }],
        destination: "/shop/:slug",
        statusCode: 301,
      },
    ];
  },
  // Filtered shop URLs: don't index them, but do follow their product links.
  // Set here rather than in generateMetadata: reading searchParams there would
  // make /shop render on every request instead of being served prerendered.
  // `has` conditions are ANDed, hence one rule per param.
  async headers() {
    return ["/shop", "/shop/:category"].flatMap((source) =>
      SHOP_FILTER_PARAMS.map((key) => ({
        source,
        has: [{ type: "query" as const, key }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      })),
    );
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Product photos are uploaded to Supabase Storage.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
    // Keep resized photos for 31 days instead of 4 hours. Uploads get a new
    // random file name, so a cached copy never goes stale; this saves Vercel
    // image transformations and re-downloads from Supabase Storage.
    minimumCacheTTL: 2678400,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
