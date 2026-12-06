import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/**
 * /robots.txt: crawl the store, skip the admin, API, cart and checkout.
 *
 * Filtered shop views (/shop?brand=...&sort=..., /shop/<category>?...) are one
 * page in endless URL combinations, so no crawler should walk them; categories
 * (/shop/<category>) and products have their own pages, in the sitemap.
 * GPTBot (OpenAI's training crawler) is kept out entirely.
 * OAI-SearchBot and ChatGPT-User (ChatGPT search), Googlebot and the rest follow
 * the `*` group, so the shop still shows up in ChatGPT and Google.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "GPTBot", disallow: "/" },
      { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/cart", "/checkout", "/shop?*", "/shop/*?*", "/search-index.json"] },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
