"use client";
import Image from "next/image";
import { useState } from "react";
import { ProductImage } from "@/components/store/product-image";

export function Gallery({ images, name, categorySlug }: { images: string[]; name: string; categorySlug?: string | null }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-zinc-200 bg-white">
        <ProductImage src={current} alt={name} categorySlug={categorySlug} sizes="(min-width: 1024px) 50vw, 100vw" priority />
      </div>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-white transition ${
                i === active ? "border-brand-400" : "border-zinc-200 hover:border-zinc-400"
              }`}
            >
              <Image src={src} alt="" fill sizes="120px" className="object-contain p-1.5" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
