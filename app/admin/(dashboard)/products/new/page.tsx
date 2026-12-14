import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
import { getConditions, requireAdmin } from "@/lib/admin";
import type { Category } from "@/lib/types";

export const metadata: Metadata = { title: "New product" };

// Admin data is per request for the signed-in owner.
export const instant = false;

export default async function NewProductPage() {
  const { supabase } = await requireAdmin();
  const [{ data }, conditions] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order"),
    getConditions(supabase),
  ]);

  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900">
        <ArrowLeft className="h-4 w-4" /> Products
      </Link>
      <PageHeader title="New product" />
      <ProductForm categories={(data ?? []) as Category[]} conditions={conditions} />
    </>
  );
}
