"use client";
import type { ProductSort } from "@/lib/data";

const OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name" },
];

export function SortSelect({ value, onChange }: { value: ProductSort; onChange: (value: ProductSort) => void }) {
  return (
    <select
      aria-label="Sort products"
      value={value}
      onChange={(e) => onChange(e.target.value as ProductSort)}
      className="h-10 cursor-pointer rounded-full border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-700 outline-none focus:border-brand-500"
    >
      {OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
