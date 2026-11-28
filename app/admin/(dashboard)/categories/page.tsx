import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { categoryTree } from "@/lib/categories";
import { categoryImage, siteImage } from "@/lib/images";
import type { Category } from "@/lib/types";
import { CategoryManager, type AdminCategory } from "./category-manager";

export const metadata: Metadata = { title: "Categories" };

// Admin data is per request for the signed-in owner.
export const instant = false;

export default async function CategoriesPage() {
  const { supabase } = await requireAdmin();
  const [{ data }, { data: products }] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order").order("name"),
    supabase.from("products").select("category_id"),
  ]);

  const countBy = new Map<string, number>();
  (products ?? []).forEach((p: { category_id: string | null }) => {
    if (p.category_id) countBy.set(p.category_id, (countBy.get(p.category_id) ?? 0) + 1);
  });

  const toAdmin = (c: Category): Omit<AdminCategory, "children"> => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    parent_id: c.parent_id ?? null,
    image: categoryImage(c),
    customImage: c.image_url ?? null,
    defaultImage: siteImage(`cat-${c.slug}`),
    products: countBy.get(c.id) ?? 0,
    childrenAreBrands: Boolean(c.children_are_brands),
  });

  const tree: AdminCategory[] = categoryTree((data ?? []) as Category[]).map((c) => ({
    ...toAdmin(c),
    children: c.children.map((k) => ({ ...toAdmin(k), children: [] })),
  }));

  return <CategoryManager tree={tree} />;
}
