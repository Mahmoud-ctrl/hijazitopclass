"use server";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { slugify } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { serverClient } from "@/lib/supabase/server";
import { ORDER_STATUSES, type OrderStatus, type Spec } from "@/lib/types";

export type FormState = { error?: string; ok?: string } | null;

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Db = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

/**
 * A free URL slug for a new row: "asus-tuf-f15", else "asus-tuf-f15-2", "-3"...
 * Names with no Latin letters or digits (e.g. Arabic) fall back to `fallback`.
 */
/** The brand a category stands for, when its parent has "subcategories are brands" on. */
async function brandFromCategory(supabase: Db, categoryId: string): Promise<string | null> {
  const { data: cat } = await supabase.from("categories").select("name, parent_id").eq("id", categoryId).maybeSingle();
  if (!cat?.parent_id) return null;
  // Errors (e.g. 004-brand-subcategories.sql not run yet) just mean "not a brand".
  const { data: parent } = await supabase.from("categories").select("children_are_brands").eq("id", cat.parent_id).maybeSingle();
  return parent?.children_are_brands ? cat.name : null;
}

async function uniqueSlug(supabase: Db, table: "products" | "categories", name: string, fallback: string) {
  const base = slugify(name) || fallback;
  // slugify only outputs a-z, 0-9 and "-", so the value is safe inside a LIKE pattern.
  const { data } = await supabase.from(table).select("slug").like("slug", `${base}%`);
  const taken = new Set((data ?? []).map((r: { slug: string }) => r.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

// ---------------------------------------------------------------- auth

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return { error: "Supabase isn't configured. Add your keys to .env.local first." };
  const supabase = await serverClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: text(fd, "email"), password: text(fd, "password") });
  if (error || !data.user) return { error: "Wrong email or password." };

  const { data: row } = await supabase.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!row) {
    await supabase.auth.signOut();
    return { error: "This account doesn't have admin access." };
  }
  redirect("/admin");
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await serverClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}

// ---------------------------------------------------------------- products

const MAX_SPECS = 40;
// "RAM: 16GB", "RAM：16GB", "RAM<tab>16GB" (pasted from a spec table) or "RAM - 16GB".
const SPEC_SEPARATORS = [/[:：]/, /\t/, /\s[-–—]\s/];

function parseSpecLine(line: string): Spec | null {
  for (const sep of SPEC_SEPARATORS) {
    const m = sep.exec(line);
    if (!m) continue;
    const label = line.slice(0, m.index).trim();
    const value = line.slice(m.index + m[0].length).trim();
    if (label && value) return { label, value };
  }
  return null;
}

// Every non-empty line must become a spec: a line we can't read is reported, never dropped.
function parseSpecs(raw: string): { specs: Spec[]; error?: string } {
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const specs: Spec[] = [];
  const bad: string[] = [];
  for (const line of lines) {
    const spec = parseSpecLine(line);
    if (spec) specs.push(spec);
    else bad.push(line);
  }
  if (bad.length)
    return {
      specs,
      error: `These specification lines need a label and a value, like "RAM: 16GB DDR5": ${bad.map((l) => `"${l}"`).join(", ")}`,
    };
  if (specs.length > MAX_SPECS) return { specs, error: `Up to ${MAX_SPECS} specifications per product (you have ${specs.length}).` };
  return { specs };
}

function parseImages(raw: string): string[] {
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((u) => typeof u === "string" && /^https:\/\//.test(u)).slice(0, 10) : [];
  } catch {
    return [];
  }
}

export async function saveProduct(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const name = text(fd, "name");
  const price = Number(text(fd, "price"));
  const compareRaw = text(fd, "compare_at_price");
  const compare = compareRaw ? Number(compareRaw) : null;
  const trackStock = fd.get("track_stock") === "on";
  // Not counted: the quantity box is hidden, so stock stays 0 and nothing is entered.
  const stock = trackStock ? Math.floor(Number(text(fd, "stock") || 0)) : 0;
  const condition = text(fd, "condition");
  const categoryId = text(fd, "category_id");

  if (name.length < 2) return { error: "Name is required." };
  if (!Number.isFinite(price) || price < 0) return { error: "Enter a valid price." };
  if (compare !== null && (!Number.isFinite(compare) || compare < 0)) return { error: "Enter a valid original price or leave it empty." };
  if (compare !== null && compare <= price)
    return { error: "The original price should be higher than the price, or leave it empty if there's no discount." };
  if (!Number.isFinite(stock) || stock < 0) return { error: "Stock can't be negative." };
  const specs = parseSpecs(text(fd, "specs"));
  if (specs.error) return { error: specs.error };

  const product = {
    name,
    brand: text(fd, "brand") || null,
    description: text(fd, "description") || null,
    category_id: UUID.test(categoryId) ? categoryId : null,
    price,
    compare_at_price: compare,
    stock,
    track_stock: trackStock,
    condition: ["new", "used", "refurbished"].includes(condition) ? condition : "new",
    specs: specs.specs,
    images: parseImages(text(fd, "images")),
    featured: fd.get("featured") === "on",
    active: fd.get("active") === "on",
  };
  // In a brand subcategory (Laptops -> HP) the brand always comes from the category.
  const brand = product.category_id ? await brandFromCategory(supabase, product.category_id) : null;
  if (brand) product.brand = brand;

  // Existing products keep their link; new ones get one made from the name.
  const insert = async () =>
    supabase.from("products").insert({ ...product, slug: await uniqueSlug(supabase, "products", name, "product") });
  let { error } = id ? await supabase.from("products").update(product).eq("id", id) : await insert();
  // Someone saved the same name at the same moment: pick the next free link and try once more.
  if (!id && error?.code === "23505") ({ error } = await insert());
  if (error) return { error: error.message };

  updateTag("catalog");
  redirect("/admin/products");
}

export async function deleteProduct(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  if (!UUID.test(id)) return;
  await supabase.from("products").delete().eq("id", id);
  updateTag("catalog");
  redirect("/admin/products");
}

export async function toggleProduct(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const field = text(fd, "field");
  if (!UUID.test(id) || !["active", "featured"].includes(field)) return;
  await supabase.from("products").update({ [field]: text(fd, "value") === "true" }).eq("id", id);
  updateTag("catalog");
  refresh();
}

// ---------------------------------------------------------------- categories

export async function saveCategory(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const name = text(fd, "name");
  if (name.length < 2) return { error: "Name is required." };
  const parentId = text(fd, "parent_id");
  const category: {
    name: string;
    slug?: string;
    description: string | null;
    parent_id: string | null;
    sort_order?: number;
    image_url?: string | null;
    children_are_brands?: boolean;
  } = {
    name,
    description: text(fd, "description") || null,
    parent_id: UUID.test(parentId) && parentId !== id ? parentId : null,
  };
  // Only sent when the photo was changed, so editing still works before 003-category-images.sql is run.
  if (fd.has("image_url")) {
    const url = text(fd, "image_url");
    if (url && !/^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\//.test(url)) return { error: "That photo link isn't valid." };
    category.image_url = url || null;
  }
  // Only sent when the switch was changed, so saving works before 004-brand-subcategories.sql is run.
  if (fd.has("children_are_brands")) category.children_are_brands = !category.parent_id && fd.get("children_are_brands") === "1";
  if (category.parent_id) {
    // One level only: a subcategory can't be the parent of another category.
    const { data: parent } = await supabase.from("categories").select("parent_id").eq("id", category.parent_id).maybeSingle();
    if (parent?.parent_id) return { error: "Pick a top-level category as the parent." };
    if (id) {
      const { count } = await supabase.from("categories").select("id", { count: "exact", head: true }).eq("parent_id", id);
      if (count) return { error: "This category has subcategories, so it can't go under another category." };
    }
  }

  // New categories, and ones moved to another group, go to the end of their list.
  const { data: current } = id
    ? await supabase.from("categories").select("parent_id").eq("id", id).maybeSingle()
    : { data: null };
  if (!id || (current?.parent_id ?? null) !== category.parent_id) {
    const last = supabase.from("categories").select("sort_order").order("sort_order", { ascending: false }).limit(1);
    const { data: rows } = await (category.parent_id ? last.eq("parent_id", category.parent_id) : last.is("parent_id", null));
    category.sort_order = (rows?.[0]?.sort_order ?? 0) + 10;
  }

  // Existing categories keep their link; new ones get one made from the name.
  const insert = async () =>
    supabase.from("categories").insert({ ...category, slug: await uniqueSlug(supabase, "categories", name, "category") });
  let { error } = id ? await supabase.from("categories").update(category).eq("id", id) : await insert();
  if (!id && error?.code === "23505") ({ error } = await insert());
  if (error) {
    if (/parent_id/.test(error.message)) return { error: "Run supabase/002-computer-parts.sql in Supabase first." };
    if (/image_url/.test(error.message)) return { error: "To save category photos, run supabase/003-category-images.sql in Supabase first." };
    if (/children_are_brands/.test(error.message))
      return { error: "To use brand subcategories, run supabase/004-brand-subcategories.sql in Supabase first." };
    return { error: error.message };
  }

  updateTag("catalog");
  refresh();
  return { ok: id ? "Saved" : "Category added" };
}

/** Move a category one place up or down among its siblings. */
export async function moveCategory(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const step = text(fd, "dir") === "up" ? -1 : 1;
  if (!UUID.test(id)) return;

  const { data: me } = await supabase.from("categories").select("parent_id").eq("id", id).maybeSingle();
  if (!me) return;
  const siblings = supabase.from("categories").select("id").order("sort_order").order("name");
  const { data } = await (me.parent_id ? siblings.eq("parent_id", me.parent_id) : siblings.is("parent_id", null));
  const ids = (data ?? []).map((r: { id: string }) => r.id);
  const i = ids.indexOf(id);
  const j = i + step;
  if (i < 0 || j < 0 || j >= ids.length) return;

  [ids[i], ids[j]] = [ids[j], ids[i]];
  // Renumber the whole list so ties and gaps from older data don't matter.
  await Promise.all(ids.map((sid, k) => supabase.from("categories").update({ sort_order: (k + 1) * 10 }).eq("id", sid)));
  updateTag("catalog");
  refresh();
}

export async function deleteCategory(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  if (!UUID.test(id)) return;
  // Products in this category stay, without a category (on delete set null).
  await supabase.from("categories").delete().eq("id", id);
  updateTag("catalog");
  refresh();
}

// ---------------------------------------------------------------- orders

export async function setOrderStatus(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(fd, "id");
  const status = text(fd, "status") as OrderStatus;
  if (!UUID.test(id) || !ORDER_STATUSES.includes(status)) return;
  const { error } = await supabase.rpc("set_order_status", { p_order_id: id, p_status: status });
  if (error) console.error("setOrderStatus", error.message);
  updateTag("catalog"); // stock may have changed
  refresh();
}
