import { ArrowLeft, ExternalLink, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteProduct } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
import { getConditions, requireAdmin } from "@/lib/admin";
import { productListParams, productListQuery } from "@/lib/pagination";
import type { Category, Product } from "@/lib/types";

export const metadata: Metadata = { title: "Edit product" };

// Admin data is per request for the signed-in owner.
export const instant = false;

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  // The list page and search this was opened from, to return to the same place.
  const listQuery = productListQuery(productListParams(await searchParams));
  const [{ data: product }, { data: categories }, conditions] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("*").order("sort_order"),
    getConditions(supabase),
  ]);
  if (!product) notFound();
  const p = product as Product;

  return (
    <>
      <Link href={`/admin/products${listQuery}`} className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900">
        <ArrowLeft className="h-4 w-4" /> Products
      </Link>
      <PageHeader
        title={p.name}
        action={
          <div className="flex gap-2">
            {p.active && (
              <Link href={`/products/${p.slug}`} target="_blank" className="btn-ghost">
                <ExternalLink className="h-4 w-4" /> View
              </Link>
            )}
            <form action={deleteProduct}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="list_query" value={listQuery} />
              <ConfirmButton
                message={`Delete "${p.name}"? Past orders keep their details. Tip: hiding the product is reversible.`}
                className="btn-ghost text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </ConfirmButton>
            </form>
          </div>
        }
      />
      <ProductForm product={p} listQuery={listQuery} categories={(categories ?? []) as Category[]} conditions={conditions} />
    </>
  );
}
