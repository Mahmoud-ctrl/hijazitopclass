"use client";
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cart, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";

export function CartView() {
  const { items, subtotal, count, deposit } = useCart();

  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center">
        <ShoppingCart className="mx-auto h-10 w-10 text-zinc-300" />
        <p className="mt-4 font-semibold">Your cart is empty</p>
        <p className="mt-1 text-sm text-zinc-500">Find a laptop, a new GPU or anything in between.</p>
        <Link href="/shop" className="btn-primary mt-6">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
      <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white">
        {items.map((item) => (
          <li key={item.id} className="flex gap-4 p-4">
            <Link href={`/products/${item.slug}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-white">
              {item.image ? (
                <Image src={item.image} alt={item.name} fill sizes="80px" className={item.image.startsWith("/images/") ? "object-cover" : "object-contain p-1"} />
              ) : (
                <div className="h-full w-full bg-zinc-100" />
              )}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex justify-between gap-3">
                <Link href={`/products/${item.slug}`} className="line-clamp-2 text-sm font-semibold hover:underline">
                  {item.name}
                </Link>
                <p className="shrink-0 font-semibold">{formatPrice(item.price * item.quantity)}</p>
              </div>
              <p className="text-xs text-zinc-500">
                {formatPrice(item.price)} each
                {item.depositPercent ? ` · ${item.depositPercent}% deposit before delivery` : ""}
              </p>
              <div className="mt-auto flex items-center justify-between pt-2">
                <div className="flex h-9 items-center rounded-lg border border-zinc-300">
                  <button type="button" aria-label="Decrease quantity" onClick={() => cart.setQuantity(item.id, item.quantity - 1)} className="flex h-full w-9 items-center justify-center text-zinc-600 hover:text-zinc-900">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-7 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={item.quantity >= item.stock}
                    onClick={() => cart.setQuantity(item.id, item.quantity + 1)}
                    className="flex h-full w-9 items-center justify-center text-zinc-600 hover:text-zinc-900 disabled:opacity-30"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button type="button" onClick={() => cart.remove(item.id)} className="flex items-center gap-1 text-sm text-zinc-500 hover:text-red-600">
                  <Trash2 className="h-4 w-4" /> Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="font-display text-lg font-semibold">Summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-zinc-500">Items ({count})</dt>
            <dd>{formatPrice(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-zinc-500">Delivery</dt>
            <dd className="text-zinc-500">Confirmed by phone</dd>
          </div>
          <div className="flex justify-between border-t border-zinc-200 pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatPrice(subtotal)}</dd>
          </div>
          {deposit > 0 && (
            <>
              <div className="flex justify-between">
                <dt>Deposit before delivery</dt>
                <dd className="font-semibold">{formatPrice(deposit)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Cash on delivery</dt>
                <dd>{formatPrice(subtotal - deposit)}</dd>
              </div>
            </>
          )}
        </dl>
        <Link href="/checkout" className="btn-primary mt-6 w-full py-3">
          Checkout <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/shop" className="mt-3 block text-center text-sm text-zinc-500 hover:text-zinc-900">
          Continue shopping
        </Link>
      </aside>
    </div>
  );
}
