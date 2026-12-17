"use client";
import { Check, Plus, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { cart } from "@/lib/cart";
import type { Product } from "@/lib/types";
import { isInStock, maxQuantity } from "@/lib/stock";

type Props = {
  product: Pick<Product, "id" | "slug" | "name" | "price" | "images" | "stock" | "track_stock" | "deposit_percent">;
  quantity?: number;
  compact?: boolean;
};

export function AddToCart({ product, quantity = 1, compact }: Props) {
  const [added, setAdded] = useState(false);
  const soldOut = !isInStock(product);

  function add() {
    cart.add(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        price: Number(product.price),
        image: product.images?.[0] ?? null,
        stock: maxQuantity(product),
        depositPercent: product.deposit_percent ?? null,
      },
      quantity,
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={add}
        disabled={soldOut}
        aria-label={soldOut ? "Out of stock" : `Add ${product.name} to cart`}
        className="ml-auto flex h-9 w-9 shrink-0 cursor-pointer sm:h-11 sm:w-11 items-center justify-center rounded-full bg-brand-400 text-ink-950 transition hover:scale-105 hover:bg-ink-950 hover:text-brand-400 active:scale-95 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
      >
        {added ? <Check className="h-4 w-4" /> : <Plus className="h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={2.5} />}
      </button>
    );
  }

  return (
    <button type="button" onClick={add} disabled={soldOut} className="btn-primary h-12 w-full px-7 text-base sm:w-auto">
      {added ? <Check className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />}
      {soldOut ? "Out of stock" : added ? "Added to cart" : "Add to cart"}
    </button>
  );
}
