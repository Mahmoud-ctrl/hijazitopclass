import { NextResponse, type NextRequest } from "next/server";
import { categoryWithChildren } from "@/lib/categories";
import { getCategories, getProducts } from "@/lib/data";

export type SearchSuggestion = {
  categories: { name: string; slug: string }[];
  products: {
    name: string;
    slug: string;
    brand: string | null;
    price: number;
    compare_at_price: number | null;
    image: string | null;
    category: string | null;
    categorySlug: string | null;
  }[];
  total: number;
};

/** Live suggestions for the search box: matching categories and the best product matches. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ categories: [], products: [], total: 0 } satisfies SearchSuggestion);

  const needle = q.toLowerCase();
  const [categories, textMatches] = await Promise.all([getCategories(), getProducts({ q })]);

  // "monitor" should also find products in the Monitors category, even if their name doesn't say so.
  const matchedCats = categories.filter((c) => c.name.toLowerCase().includes(needle));
  const inCats = matchedCats.length
    ? await getProducts({ categoryIds: matchedCats.flatMap((c) => categoryWithChildren(categories, c.id)) })
    : [];
  const seen = new Set(textMatches.map((p) => p.id));
  const products = [...textMatches, ...inCats.filter((p) => !seen.has(p.id))];

  // Name matches first, then brand, then description-only matches.
  const rank = (p: (typeof products)[number]) =>
    p.name.toLowerCase().startsWith(needle) ? 0 : p.name.toLowerCase().includes(needle) ? 1 : p.brand?.toLowerCase().includes(needle) ? 2 : 3;
  const ranked = [...products].sort((a, b) => rank(a) - rank(b));

  const body: SearchSuggestion = {
    categories: matchedCats
      .slice(0, 3)
      .map((c) => ({ name: c.name, slug: c.slug })),
    products: ranked.slice(0, 6).map((p) => ({
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      price: Number(p.price),
      compare_at_price: p.compare_at_price === null ? null : Number(p.compare_at_price),
      image: p.images[0] ?? null,
      category: p.category?.name ?? null,
      categorySlug: p.category?.slug ?? null,
    })),
    total: textMatches.length,
  };

  return NextResponse.json(body, { headers: { "Cache-Control": "public, max-age=60" } });
}
