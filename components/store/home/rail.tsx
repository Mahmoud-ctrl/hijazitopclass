"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";

/** Horizontal, snap-scrolling row with arrow buttons. Children are the slides. */
export function Rail({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={ref}
        role="region"
        aria-label={label}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:gap-4 sm:scroll-px-6 sm:px-6"
      >
        {children}
      </div>
      <div className="mt-6 hidden justify-center gap-2 sm:flex">
        <button type="button" onClick={() => scroll(-1)} aria-label={`Scroll ${label} left`} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-zinc-300 bg-white text-ink-950 transition hover:border-ink-950 hover:bg-ink-950 hover:text-white">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => scroll(1)} aria-label={`Scroll ${label} right`} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-zinc-300 bg-white text-ink-950 transition hover:border-ink-950 hover:bg-ink-950 hover:text-white">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export function RailItem({ children }: { children: React.ReactNode }) {
  // flex lets the card stretch to the height of the tallest card in the row.
  return <div className="flex w-[70%] shrink-0 snap-start sm:w-[42%] md:w-[31%] xl:w-[calc(25%-12px)] [&>*]:w-full">{children}</div>;
}
