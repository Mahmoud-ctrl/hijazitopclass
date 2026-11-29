"use client";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { AddToCart } from "@/components/store/add-to-cart";
import { WhatsAppIcon } from "@/components/store/icons";
import type { Product } from "@/lib/types";
import { isInStock, maxQuantity } from "@/lib/stock";

export function Purchase({ product, askLink }: { product: Product; askLink: string | null }) {
  const [qty, setQty] = useState(1);
  const max = Math.max(1, maxQuantity(product));

  return (
    <div className="flex flex-wrap items-center gap-3">
      {isInStock(product) && (
        <div className="flex h-12 items-center rounded-lg border border-zinc-300 bg-white">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-full w-11 items-center justify-center text-zinc-600 hover:text-zinc-900">
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-8 text-center font-semibold tabular-nums">{qty}</span>
          <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(max, q + 1))} className="flex h-full w-11 items-center justify-center text-zinc-600 hover:text-zinc-900">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      )}
      <AddToCart product={product} quantity={qty} />
      {askLink && (
        <a href={askLink} target="_blank" rel="noreferrer" className="btn-ghost h-12 px-5">
          <WhatsAppIcon className="h-5 w-5 text-green-600" /> Ask on WhatsApp
        </a>
      )}
    </div>
  );
}
