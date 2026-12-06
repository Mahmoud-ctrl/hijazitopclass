import type { NextConfig } from "next";

/** Query params that make /shop a filtered view (see app/(store)/shop/shop-state.ts). */
const SHOP_FILTER_PARAMS = ["category", "q", "sort", "min", "max", "brand", "cond", "sale", "stock"];

const nextConfig: NextConfig = {
  // Filtered /shop URLs: don't index them, but do follow their product links.
  // Set here rather than in generateMetadata: reading searchParams there would
  // make /shop render on every request instead of being served prerendered.
  // `has` conditions are ANDed, hence one rule per param.
  async headers() {
    return SHOP_FILTER_PARAMS.map((key) => ({
      source: "/shop",
      has: [{ type: "query" as const, key }],
      headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
    }));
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
