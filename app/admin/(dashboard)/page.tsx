import { Package, ReceiptText, TriangleAlert, Wallet } from "lucide-react";
import Link from "next/link";
import { Card, EmptyState, PageHeader, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatPrice, orderNumber } from "@/lib/format";
import type { Order, Product } from "@/lib/types";

const LOW_STOCK = 3;

// Admin data is per request for the signed-in owner.
export const instant = false;

export default async function DashboardPage() {
  const { supabase } = await requireAdmin();

  const [orders, recent, products, lowStock] = await Promise.all([
    supabase.from("orders").select("status, total"),
    supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(6),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("active", true),
    supabase.from("products").select("id, name, stock").eq("active", true).eq("track_stock", true).lte("stock", LOW_STOCK).order("stock").limit(8),
  ]);

  const all = (orders.data ?? []) as Pick<Order, "status" | "total">[];
  const pending = all.filter((o) => o.status === "pending").length;
  const revenue = all.filter((o) => o.status === "delivered").reduce((n, o) => n + Number(o.total), 0);
  const open = all.filter((o) => ["confirmed", "shipped"].includes(o.status)).reduce((n, o) => n + Number(o.total), 0);
  const low = (lowStock.data ?? []) as Pick<Product, "id" | "name" | "stock">[];

  const stats = [
    { label: "Pending orders", value: String(pending), icon: ReceiptText, href: "/admin/orders?status=pending", accent: pending > 0 },
    { label: "Delivered revenue", value: formatPrice(revenue), icon: Wallet, href: "/admin/orders?status=delivered" },
    { label: "In progress", value: formatPrice(open), icon: ReceiptText, href: "/admin/orders" },
    { label: "Active products", value: String(products.count ?? 0), icon: Package, href: "/admin/products" },
  ];

  return (
    <>
      <PageHeader title="Dashboard" description="Your store at a glance." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className={`p-5 transition hover:shadow-md ${s.accent ? "border-brand-400 ring-2 ring-brand-400/30" : ""}`}>
              <div className="flex items-center justify-between text-zinc-500">
                <p className="text-sm font-medium">{s.label}</p>
                <s.icon className="h-4 w-4" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-zinc-900">{s.value}</p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <h2 className="font-semibold">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm text-zinc-500 hover:text-zinc-900">View all</Link>
          </div>
          {(recent.data ?? []).length === 0 ? (
            <EmptyState>No orders yet. They&apos;ll show up here as soon as customers check out.</EmptyState>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {(recent.data as Order[]).map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-4 px-5 py-3 text-sm hover:bg-zinc-50">
                    <span className="w-20 font-mono font-semibold">{orderNumber(o.number)}</span>
                    <span className="min-w-0 flex-1 truncate">{o.customer_name}</span>
                    <span className="hidden text-zinc-500 sm:block">{formatDate(o.created_at)}</span>
                    <StatusBadge status={o.status} />
                    <span className="w-24 text-right font-semibold">{formatPrice(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2 border-b border-zinc-100 px-5 py-4">
            <TriangleAlert className="h-4 w-4 text-amber-500" />
            <h2 className="font-semibold">Low stock</h2>
          </div>
          {low.length === 0 ? (
            <EmptyState>Everything is well stocked.</EmptyState>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {low.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/products/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-zinc-50">
                    <span className="truncate">{p.name}</span>
                    <span className={`shrink-0 font-semibold ${p.stock === 0 ? "text-red-600" : "text-amber-600"}`}>{p.stock} left</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
