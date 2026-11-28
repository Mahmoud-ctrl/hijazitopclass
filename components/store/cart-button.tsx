"use client";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useCart } from "@/lib/cart";

export function CartButton() {
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${count} items`}
      className="relative flex h-11 w-11 items-center justify-center rounded-full bg-ink-950 text-white transition hover:bg-ink-700"
    >
      <ShoppingBag className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-400 px-1 text-[11px] font-extrabold text-ink-950 ring-2 ring-white">
          {count}
        </span>
      )}
    </Link>
  );
}
