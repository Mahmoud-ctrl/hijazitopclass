import { getCatalogIndex } from "@/lib/data";
import type { SearchIndex } from "@/lib/search";

/**
 * /search-index.json: every visible product and category, trimmed for the
 * header search box, which loads it once and searches in the browser. It's
 * prerendered and cached under the `catalog` tag like the rest of the store,
 * so typing in the search box never runs a function or queries Supabase.
 */
export async function GET() {
  const { products, categories } = await getCatalogIndex();
  const body: SearchIndex = {
    categories: categories.map(({ id, name, slug, parent_id }) => ({ id, name, slug, parent_id: parent_id ?? null })),
    products: products.map((p) => ({
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      description: p.description,
      price: Number(p.price),
      compare_at_price: p.compare_at_price === null ? null : Number(p.compare_at_price),
      image: p.images[0] ?? null,
      category: p.category?.name ?? null,
      categorySlug: p.category?.slug ?? null,
      category_id: p.category_id,
    })),
  };
  return Response.json(body);
}
