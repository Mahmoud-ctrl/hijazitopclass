"use client";
import { CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import { WhatsAppIcon } from "@/components/store/icons";
import { cart, useCart, type CartItem } from "@/lib/cart";
import { formatPrice, orderNumber } from "@/lib/format";
import { whatsappLink } from "@/lib/site";
import { placeOrder, type CheckoutState } from "./actions";

export function CheckoutForm() {
  const { items, subtotal, deposit } = useCart();
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, { status: "idle" });
  // Keep a copy of what was ordered so the confirmation can show it after the cart is cleared.
  const [ordered, setOrdered] = useState<CartItem[]>([]);

  useEffect(() => {
    if (state.status === "success") cart.clear();
    if (state.status === "error" && state.current) cart.refresh(state.current);
  }, [state]);

  if (state.status === "success") {
    const lines = ordered.map((i) => `• ${i.quantity} × ${i.name}`).join("\n");
    const wa = whatsappLink(
      `Hi Top Class! I just placed order ${orderNumber(state.orderNumber)} (${formatPrice(state.total)}).\n${lines}` +
        (state.deposit > 0 ? `\nI'd like to arrange the ${formatPrice(state.deposit)} deposit.` : ""),
    );
    return (
      <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-10 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
        <h2 className="mt-4 font-display text-2xl font-bold">
          {state.deposit > 0 ? "Order received. Next step: your deposit" : "Thank you! Your order is in."}
        </h2>
        <p className="mt-2 text-zinc-600">
          Order <span className="font-semibold text-zinc-900">{orderNumber(state.orderNumber)}</span>, total{" "}
          <span className="font-semibold text-zinc-900">{formatPrice(state.total)}</span>.{" "}
          {state.deposit > 0
            ? "We'll start delivery once the deposit is paid. Message us to arrange it, or wait for our call."
            : "We'll call you shortly to confirm delivery."}
        </p>
        {state.deposit > 0 && <PaymentSplit deposit={state.deposit} total={state.total} className="mx-auto mt-6 max-w-xs text-left" />}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="btn-dark">
              <WhatsAppIcon className="h-4 w-4" /> {state.deposit > 0 ? "Arrange deposit on WhatsApp" : "Send on WhatsApp"}
            </a>
          )}
          <Link href="/shop" className="btn-ghost">
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center">
        <p className="font-semibold">Your cart is empty</p>
        <Link href="/shop" className="btn-primary mt-5">
          Browse products
        </Link>
      </div>
    );
  }

  const err = state.status === "error" ? state : null;
  const payload = JSON.stringify(items.map((i) => ({ id: i.id, quantity: i.quantity })));

  return (
    <form
      onSubmit={(e) => {
        // Submit manually so the fields keep their values if validation fails.
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setOrdered(items);
        startTransition(() => action(fd));
      }}
      className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]"
    >
      <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="font-display text-lg font-semibold">Delivery details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" name="name" error={err?.fields?.name} autoComplete="name" required />
          <Field label="Phone number" name="phone" type="tel" error={err?.fields?.phone} autoComplete="tel" placeholder="+961 …" required />
        </div>
        <Field label="City / area" name="city" autoComplete="address-level2" />
        <Field label="Address" name="address" error={err?.fields?.address} autoComplete="street-address" placeholder="Street, building, floor" required />
        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Notes (optional)</span>
          <textarea name="notes" rows={3} className="input mt-1" placeholder="Best time to call, landmarks…" />
        </label>
        <input type="hidden" name="items" value={payload} />
        <input type="hidden" name="deposit" value={deposit} />
        <div className="rounded-xl bg-brand-50 p-4 text-sm text-brand-700">
          {deposit > 0 ? (
            <>
              <span className="font-semibold">{formatPrice(deposit)} deposit before delivery.</span> Nothing to pay on this page: place the
              order, then we&apos;ll arrange the deposit by phone or WhatsApp. You pay the rest in cash when it arrives.
            </>
          ) : (
            <>
              <span className="font-semibold">Cash on delivery.</span> Pay when you receive your order.
            </>
          )}
        </div>
      </div>

      <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-6">
        <h2 className="font-display text-lg font-semibold">Your order</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span className="text-zinc-600">
                {i.quantity} × {i.name}
              </span>
              <span className="shrink-0 font-medium">{formatPrice(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between border-t border-zinc-200 pt-4 font-semibold">
          <span>Total</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        {deposit > 0 && <PaymentSplit deposit={deposit} total={subtotal} className="mt-3" />}
        {err && !err.fields && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{err.message}</p>}
        <button type="submit" disabled={pending} className="btn-primary mt-6 w-full py-3">
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {pending ? "Placing order…" : "Place order"}
        </button>
      </aside>
    </form>
  );
}

/** What's paid before delivery and what's left to pay in cash. */
function PaymentSplit({ deposit, total, className = "" }: { deposit: number; total: number; className?: string }) {
  return (
    <dl className={`space-y-2 text-sm ${className}`}>
      <div className="flex justify-between gap-3">
        <dt>Deposit before delivery</dt>
        <dd className="font-semibold">{formatPrice(deposit)}</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-zinc-500">Cash on delivery</dt>
        <dd>{formatPrice(total - deposit)}</dd>
      </div>
    </dl>
  );
}

function Field({ label, error, ...props }: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      <input {...props} className={`input mt-1 ${error ? "border-red-400" : ""}`} aria-invalid={Boolean(error)} />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
