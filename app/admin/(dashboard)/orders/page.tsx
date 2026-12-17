import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmptyState, PageHeader, StatusBadge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatPrice, orderNumber } from "@/lib/format";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Orders" };

// Admin data is per request for the signed-in owner.
export const instant = false;

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const { supabase } = await requireAdmin();
  const { status: raw } = await searchParams;
  const status = ORDER_STATUSES.includes(raw as OrderStatus) ? (raw as OrderStatus) : undefined;

  let query = supabase.from("orders").select("*, order_items(quantity)").order("created_at", { ascending: false }).limit(200);
  if (status) query = query.eq("status", status);
  const { data } = await query;
  const orders = (data ?? []) as (Order & { order_items: { quantity: number }[] })[];

  return (
    <>
      <PageHeader title="Orders" description="Customer orders placed on the website (cash on delivery, some with a deposit first)." />

      <div className="mb-4 flex gap-2 overflow-x-auto">
        {[undefined, ...ORDER_STATUSES].map((s) => (
          <Link
            key={s ?? "all"}
            href={s ? `/admin/orders?status=${s}` : "/admin/orders"}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium capitalize transition ${
              s === status ? "bg-ink-900 text-white" : "bg-white text-zinc-600 hover:bg-zinc-200"
            }`}
          >
            {s ?? "All"}
          </Link>
        ))}
      </div>

      <Card className="overflow-hidden">
        {orders.length === 0 ? (
          <EmptyState>No {status ?? ""} orders.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Phone</th>
                  <th className="px-5 py-3 font-medium">Items</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-zinc-50">
                    <td className="px-5 py-3">
                      <Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold hover:underline">
                        {orderNumber(o.number)}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <Link href={`/admin/orders/${o.id}`} className="hover:underline">{o.customer_name}</Link>
                      {o.city && <p className="text-xs text-zinc-500">{o.city}</p>}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-zinc-600">{o.phone}</td>
                    <td className="px-5 py-3 text-zinc-600">{o.order_items.reduce((n, i) => n + i.quantity, 0)}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-zinc-600">{formatDate(o.created_at)}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={o.status} />
                      {o.status === "pending" && Number(o.deposit) > 0 && (
                        <p className="mt-1 whitespace-nowrap text-xs font-medium text-amber-700">Deposit needed: {formatPrice(o.deposit)}</p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold">{formatPrice(o.total)}</td>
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
