"use client";
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";

/** On mobile the filters sit behind a button; on desktop they are always shown. */
export function FiltersToggle({ activeCount, children }: { activeCount: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" />
        {open ? "Hide filters" : "Filters"}
        {activeCount > 0 && (
          <span className="rounded-full bg-brand-400 px-2 py-0.5 text-xs font-bold text-ink-950">{activeCount}</span>
        )}
      </button>
      <div className={open ? "block" : "hidden lg:block"}>{children}</div>
    </>
  );
}
