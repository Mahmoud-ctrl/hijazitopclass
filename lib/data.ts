import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { discount } from "./format";
import { siteImage } from "./images";
import { publicClient } from "./supabase/public";
import type { Category, Product } from "./types";
import { isInStock } from "./stock";

/**
 * Public catalog reads. They use the cookie-free anon client so they can be
 * cached and prerendered. Admin mutations call updateTag("catalog").
 *
 * Supabase egress: on serverless hosting each "use cache" function runs again
 * whenever a page that uses it is regenerated, so these caches live for the
 * `max` profile (refreshed monthly) and rely on updateTag("catalog") for
 * changes, instead of re-reading Supabase every hour.
 */

/** One product page: everything, specs included. */
const PRODUCT_FIELDS = "*, category:categories(name, slug)";

/**
 * Lists (cards, sitemap, search): every column except `specs`. Pasted spec
 * sheets are the bulk of a row and only the product page shows them.
 */
const LIST_FIELDS =
  "id, name, slug, brand, description, category_id, price, compare_at_price, stock, track_stock, deposit_percent, condition, images, featured, active, created_at, updated_at, category:categories(name, slug)";

/**
 * Every product gets at least one image. Order: photos uploaded in Admin, then
 * /public/images/products/<slug>.webp, then its category photo (cat-<slug>.webp).
 */
function withImages(p: Product): Product {
  if (p.images?.length) return p;
  const img = siteImage(`products/${p.slug}`) ?? (p.category?.slug ? siteImage(`cat-${p.category.slug}`) : null);
  return img ? { ...p, images: [img] } : p;
}

/** List rows, with the specs they weren't fetched with set to empty. */
const withAllImages = (rows: unknown): Product[] =>
  ((rows as Product[] | null) ?? []).map((p) => withImages({ ...p, specs: p.specs ?? [] }));

export type ProductSort = "newest" | "price-asc" | "price-desc" | "name";

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");

  const supabase = publicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("categories").select("*").order("sort_order").order("name");
  if (error) console.error("getCategories", error.message);
  return (data as Category[]) ?? [];
}

export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");

  const supabase = publicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("products")
    .select(LIST_FIELDS)
    .eq("active", true)
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) console.error("getFeaturedProducts", error.message);
  return withAllImages(data);
}

function cleanSearch(q: string) {
  // PostgREST filter syntax uses , ( ) and * so strip them from user input.
  return q.replace(/[,()*%\:"']/g, " ").trim().slice(0, 60);
}

export async function getProducts(opts: {
  categoryIds?: string[];
  q?: string;
  sort?: ProductSort;
  inStock?: boolean;
}): Promise<Product[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");

  const supabase = publicClient();
  if (!supabase) return [];

  let query = supabase
    .from("products")
    .select(LIST_FIELDS)
    .eq("active", true);

  if (opts.categoryIds?.length) query = query.in("category_id", opts.categoryIds);
  if (opts.inStock) query = query.or("track_stock.eq.false,stock.gt.0");

  const q = opts.q ? cleanSearch(opts.q) : "";
  if (q) query = query.or(`name.ilike.*${q}*,brand.ilike.*${q}*,description.ilike.*${q}*`);

  switch (opts.sort) {
    case "price-asc":
      query = query.order("price", { ascending: true });
      break;
    case "price-desc":
      query = query.order("price", { ascending: false });
      break;
    case "name":
      query = query.order("name");
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const { data, error } = await query.limit(120);
  if (error) console.error("getProducts", error.message);
  return withAllImages(data);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");

  const supabase = publicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_FIELDS)
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  if (error) console.error("getProductBySlug", error.message);
  return data ? withImages(data as Product) : null;
}

export async function getRelatedProducts(product: Pick<Product, "id" | "category_id">): Promise<Product[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");

  const supabase = publicClient();
  if (!supabase || !product.category_id) return [];
  const { data } = await supabase
    .from("products")
    .select(LIST_FIELDS)
    .eq("active", true)
    .eq("category_id", product.category_id)
    .neq("id", product.id)
    .limit(4);
  return withAllImages(data);
}

/** Every visible product and category, for sitemap.xml and llms.txt. */
export async function getCatalogIndex(): Promise<{ products: Product[]; categories: Category[] }> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");

  const supabase = publicClient();
  if (!supabase) return { products: [], categories: [] };
  const [{ data, error }, categories] = await Promise.all([
    supabase.from("products").select(LIST_FIELDS).eq("active", true).order("created_at", { ascending: false }).limit(1000),
    getCategories(),
  ]);
  if (error) console.error("getCatalogIndex", error.message);
  return { products: withAllImages(data), categories };
}

/**
 * The whole catalog for /shop, which filters and sorts it in the browser. It
 * reuses getCatalogIndex's cached query (one read for every filter combination)
 * and drops what product cards never show, to keep the page small.
 */
export async function getShopCatalog(): Promise<{ products: Product[]; categories: Category[] }> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");

  const { products, categories } = await getCatalogIndex();
  return { products: products.map((p) => ({ ...p, specs: [], images: p.images.slice(0, 1) })), categories };
}

/** Everything the home page needs, in one cached read. */
export async function getStorefront(): Promise<{
  featured: Product[];
  deals: Product[];
  newArrivals: Product[];
  categoryCounts: Record<string, number>;
}> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");

  const empty = { featured: [], deals: [], newArrivals: [], categoryCounts: {} };
  const supabase = publicClient();
  if (!supabase) return empty;

  const { data, error } = await supabase
    .from("products")
    .select(LIST_FIELDS)
    .eq("active", true)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) {
    console.error("getStorefront", error.message);
    return empty;
  }

  const all = withAllImages(data);
  const categoryCounts: Record<string, number> = {};
  for (const p of all) if (p.category_id) categoryCounts[p.category_id] = (categoryCounts[p.category_id] ?? 0) + 1;

  const inStock = all.filter(isInStock);
  const deals = inStock
    .filter((p) => p.compare_at_price && Number(p.compare_at_price) > Number(p.price))
    .sort((a, b) => discount(b) - discount(a))
    .slice(0, 8);
  const featured = [...all].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 8);

  return { featured, deals, newArrivals: all.slice(0, 10), categoryCounts };
}
