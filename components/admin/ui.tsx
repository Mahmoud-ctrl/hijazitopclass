import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { pageList } from "@/lib/pagination";
import type { OrderStatus } from "@/lib/types";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-zinc-200 bg-white ${className}`}>{children}</div>;
}

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  shipped: "bg-violet-100 text-violet-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-zinc-200 text-zinc-600",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[status]}`}>{status}</span>;
}

export function Pagination({
  page,
  pageSize,
  total,
  href,
}: {
  page: number;
  pageSize: number;
  total: number;
  href: (page: number) => string;
}) {
  const pageCount = Math.ceil(total / pageSize);
  if (pageCount <= 1) return null;
  const base = "flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg px-3 text-sm font-medium tabular-nums";
  const idle = "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400";
  const step = (to: number, children: React.ReactNode) =>
    to < 1 || to > pageCount ? (
      <span aria-disabled className={`${base} border border-zinc-200 bg-white text-zinc-700 opacity-40`}>{children}</span>
    ) : (
      <Link href={href(to)} className={`${base} ${idle}`}>{children}</Link>
    );

  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-zinc-500">
        Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        {step(page - 1, <><ChevronLeft className="h-4 w-4" /><span className="sr-only sm:not-sr-only">Previous</span></>)}
        {pageList(page, pageCount).map((n, i) =>
          n === "gap" ? (
            <span key={`gap-${i}`} aria-hidden className="px-1 text-sm text-zinc-400">…</span>
          ) : (
            <Link
              key={n}
              href={href(n)}
              aria-label={`Page ${n}`}
              aria-current={n === page ? "page" : undefined}
              className={`${base} ${n === page ? "bg-ink-950 text-white" : idle}`}
            >
              {n}
            </Link>
          ),
        )}
        {step(page + 1, <><span className="sr-only sm:not-sr-only">Next</span><ChevronRight className="h-4 w-4" /></>)}
      </div>
    </nav>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="p-10 text-center text-sm text-zinc-500">{children}</div>;
}
