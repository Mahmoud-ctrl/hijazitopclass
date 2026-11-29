import { Eye, EyeOff, Plus, Search, Star } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { toggleProduct } from "@/app/admin/actions";
import { Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { tracksStock } from "@/lib/stock";

export const metadata: Metadata = { title: "Products" };

// Admin data is per request for the signed-in owner.
export const instant = false;

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  const { supabase } = await requireAdmin();
  const { q: rawQ } = await searchParams;
  const q = (Array.isArray(rawQ) ? rawQ[0] : rawQ)?.replace(/[,()*%\\:"']/g, " ").trim() ?? "";

  let query = supabase.from("products").select("*, category:categories(name, slug)").order("created_at", { ascending: false }).limit(300);
  if (q) query = query.or(`name.ilike.*${q}*,brand.ilike.*${q}*`);
  const { data } = await query;
  const products = (data ?? []) as Product[];

  return (
    <>
      <PageHeader
        title="Products"
        description={`${products.length} ${products.length === 1 ? "product" : "products"}${q ? ` matching “${q}”` : ""}`}
        action={
          <Link href="/admin/products/new" className="btn-primary">
            <Plus className="h-4 w-4" /> Add product
          </Link>
        }
      />

      <Form action="/admin/products" className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input name="q" defaultValue={q} placeholder="Search by name or brand" className="input pl-9" />
      </Form>

      <Card className="overflow-hidden">
        {products.length === 0 ? (
          <EmptyState>
            {q ? "No products match your search." : "No products yet. Click “Add product” to create your first one."}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 text-right font-medium">Price</th>
                  <th className="px-5 py-3 text-right font-medium">Stock</th>
                  <th className="px-5 py-3 text-center font-medium">Featured</th>
                  <th className="px-5 py-3 text-center font-medium">Visible</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {products.map((p) => (
                  <tr key={p.id} className={`hover:bg-zinc-50 ${p.active ? "" : "opacity-60"}`}>
                    <td className="px-5 py-3">
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50">
                          {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="40px" className="object-contain" />}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium hover:underline">{p.name}</p>
                          {p.brand && <p className="text-xs text-zinc-500">{p.brand}</p>}
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-zinc-600">{p.category?.name ?? "—"}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-medium">{formatPrice(p.price)}</td>
                    {tracksStock(p) ? (
                      <td className={`px-5 py-3 text-right font-medium ${p.stock === 0 ? "text-red-600" : p.stock <= 3 ? "text-amber-600" : ""}`}>
                        {p.stock}
                      </td>
                    ) : (
                      <td className="px-5 py-3 text-right text-xs text-zinc-400" title="Stock isn't counted for this product">Not tracked</td>
                    )}
                    <td className="px-5 py-3 text-center">
                      <ToggleButton id={p.id} field="featured" value={p.featured} label={p.featured ? "Unfeature" : "Feature"}>
                        <Star className={`h-4 w-4 ${p.featured ? "fill-brand-400 text-brand-500" : "text-zinc-300"}`} />
                      </ToggleButton>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <ToggleButton id={p.id} field="active" value={p.active} label={p.active ? "Hide from store" : "Show in store"}>
                        {p.active ? <Eye className="h-4 w-4 text-green-600" /> : <EyeOff className="h-4 w-4 text-zinc-400" />}
                      </ToggleButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

function ToggleButton({
  id,
  field,
  value,
  label,
  children,
}: {
  id: string;
  field: "featured" | "active";
  value: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <form action={toggleProduct} className="inline">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value={field} />
      <input type="hidden" name="value" value={String(!value)} />
      <button type="submit" title={label} aria-label={label} className="rounded-md p-1.5 hover:bg-zinc-200">
        {children}
      </button>
    </form>
  );
}
