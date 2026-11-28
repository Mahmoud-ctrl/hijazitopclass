"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name" },
];

export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <select
      aria-label="Sort products"
      value={value}
      onChange={(e) => {
        const next = new URLSearchParams(searchParams);
        if (e.target.value === "newest") next.delete("sort");
        else next.set("sort", e.target.value);
        const s = next.toString();
        router.push(s ? `${pathname}?${s}` : pathname);
      }}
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
