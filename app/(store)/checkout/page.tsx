import type { Metadata } from "next";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: true } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight">Checkout</h1>
      <p className="mt-1 text-sm text-zinc-500">Pay cash on delivery. We&apos;ll call you to confirm your order and delivery fee.</p>
      <CheckoutForm />
    </div>
  );
}
