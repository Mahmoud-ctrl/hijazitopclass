"use client";
import type { ShopSort } from "./shop-state";

const OPTIONS: { value: ShopSort; label: string }[] = [
  { value: "relevance", label: "Best match" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name" },
];

export function SortSelect({
  value,
  searching,
  onChange,
}: {
  value: ShopSort;
  searching: boolean;
  onChange: (value: ShopSort) => void;
}) {
  return (
    <select
      aria-label="Sort products"
      value={value}
      onChange={(e) => onChange(e.target.value as ShopSort)}
      className="h-10 cursor-pointer rounded-full border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-700 outline-none focus:border-brand-500"
    >
      {OPTIONS.filter((o) => searching || o.value !== "relevance").map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
