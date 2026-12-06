import type { MetadataRoute } from "next";
import { getCatalogIndex } from "@/lib/data";
import { absoluteUrl } from "@/lib/site";

/** /sitemap.xml: main pages and every visible product (with its photos). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getCatalogIndex();
  const latest = products.reduce<string | undefined>((max, p) => {
    const t = p.updated_at ?? p.created_at;
    return !max || t > max ? t : max;
  }, undefined);

  return [
    { url: absoluteUrl("/"), lastModified: latest, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/shop"), lastModified: latest, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/contact"), changeFrequency: "monthly", priority: 0.5 },
    // No /shop?category=... entries: robots.txt disallows /shop?* and /shop is their canonical.
    ...products.map((p) => ({
      url: absoluteUrl(`/products/${p.slug}`),
      lastModified: p.updated_at ?? p.created_at,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: p.images.slice(0, 5).map(absoluteUrl),
    })),
  ];
}
