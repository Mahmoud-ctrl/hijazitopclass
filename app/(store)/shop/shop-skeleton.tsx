/** Placeholder while a shop page renders (only shown for categories added since the last build). */
export function ShopSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
      <div className="hidden space-y-2 lg:block">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-9 animate-pulse rounded-lg bg-zinc-200/70" />
        ))}
      </div>
      <div>
        <div className="h-9 w-56 animate-pulse rounded-lg bg-zinc-200/70" />
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-zinc-200/70" />
          ))}
        </div>
      </div>
    </div>
  );
}
