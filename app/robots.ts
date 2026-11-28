import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** /robots.txt: crawl the store, skip the admin, API, cart and checkout. AI crawlers are welcome. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/cart", "/checkout"] }],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
