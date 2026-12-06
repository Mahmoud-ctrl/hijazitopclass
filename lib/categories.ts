import type { Category } from "./types";

export type CategoryNode = Category & { children: Category[] };

/** Top-level categories (in order) with their subcategories attached. */
export function categoryTree(categories: Category[]): CategoryNode[] {
  const ids = new Set(categories.map((c) => c.id));
  const top = categories.filter((c) => !c.parent_id || !ids.has(c.parent_id));
  return top.map((c) => ({ ...c, children: categories.filter((k) => k.parent_id === c.id) }));
}

/** The category plus all of its subcategories, for filtering products. */
export function categoryWithChildren(categories: Pick<Category, "id" | "parent_id">[], id: string): string[] {
  return [id, ...categories.filter((c) => c.parent_id === id).map((c) => c.id)];
}

/** The static page for a category: /shop/<slug>. */
export function categoryPath(slug: string) {
  return `/shop/${slug}`;
}
