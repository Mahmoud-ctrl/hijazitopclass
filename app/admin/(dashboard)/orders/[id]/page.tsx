import { ArrowLeft, MapPin, Phone, StickyNote } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { setOrderStatus } from "@/app/admin/actions";
import { Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/store/icons";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatPrice, orderNumber } from "@/lib/format";
import { ORDER_STATUSES, type Order } from "@/lib/types";

export const metadata: Metadata = { title: "Order" };

// Admin data is per request for the signed-in owner.
export const instant = false;

export default async function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const { data } = await supabase.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const order = data as Order;
  const items = order.order_items ?? [];
  const waNumber = order.phone.replace(/[^\d]/g, "");
  const waText = encodeURIComponent(`Hello ${order.customer_name}, this is Top Class about your order ${orderNumber(order.number)}.`);

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>
      <PageHeader
        title={`Order ${orderNumber(order.number)}`}
        description={`Placed ${formatDate(order.created_at)}`}
        action={<StatusBadge status={order.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="border-b border-zinc-100 px-5 py-4 font-semibold">Items</h2>
          <ul className="divide-y divide-zinc-100">
            {items.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                <div>
                  {i.product_id ? (
                    <Link href={`/admin/products/${i.product_id}`} className="font-medium hover:underline">{i.product_name}</Link>
                  ) : (
                    <span className="font-medium">{i.product_name}</span>
                  )}
                  <p className="text-zinc-500">
                    {i.quantity} × {formatPrice(i.unit_price)}
                  </p>
                </div>
                <span className="font-semibold">{formatPrice(Number(i.unit_price) * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-zinc-200 px-5 py-4 font-semibold">
            <span>Total</span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-semibold">Update status</h2>
            <p className="mt-1 text-xs text-zinc-500">Cancelling an order puts its items back in stock.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {ORDER_STATUSES.map((s) => (
                <form key={s} action={setOrderStatus}>
                  <input type="hidden" name="id" value={order.id} />
                  <input type="hidden" name="status" value={s} />
                  <button
                    type="submit"
                    disabled={s === order.status}
                    className={`w-full rounded-lg border px-3 py-2 text-sm font-medium capitalize transition ${
                      s === order.status
                        ? "border-ink-900 bg-ink-900 text-white"
                        : s === "cancelled"
                          ? "border-zinc-200 text-red-600 hover:bg-red-50"
                          : "border-zinc-200 hover:bg-zinc-100"
                    }`}
                  >
                    {s}
                  </button>
                </form>
              ))}
            </div>
          </Card>

          <Card className="space-y-3 p-5 text-sm">
            <h2 className="font-semibold">Customer</h2>
            <p className="font-medium">{order.customer_name}</p>
            <p className="flex gap-2 text-zinc-700"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />{order.phone}</p>
            <p className="flex gap-2 text-zinc-700">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              <span>{[order.address, order.city].filter(Boolean).join(", ")}</span>
            </p>
            {order.notes && (
              <p className="flex gap-2 text-zinc-700">
                <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                <span className="whitespace-pre-line">{order.notes}</span>
              </p>
            )}
            <div className="flex gap-2 pt-2">
              <a href={`tel:${order.phone}`} className="btn-ghost flex-1">
                <Phone className="h-4 w-4" /> Call
              </a>
              <a href={`https://wa.me/${waNumber}?text=${waText}`} target="_blank" rel="noreferrer" className="btn-ghost flex-1">
                <WhatsAppIcon className="h-4 w-4 text-green-600" /> WhatsApp
              </a>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
