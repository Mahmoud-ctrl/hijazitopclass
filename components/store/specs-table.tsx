import type { Spec } from "@/lib/types";

/** The specifications table on the product page, also used as the live preview in Admin. */
export function SpecsTable({ specs, className = "" }: { specs: Spec[]; className?: string }) {
  return (
    <dl className={`divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white text-sm ${className}`}>
      {specs.map((s, i) =>
        s.label && s.value ? (
          <div key={i} className="grid grid-cols-3 gap-4 px-4 py-2.5">
            <dt className="font-medium text-zinc-500">{s.label}</dt>
            <dd className="col-span-2 whitespace-pre-line text-zinc-900">{s.value}</dd>
          </div>
        ) : s.label ? (
          // A heading with nothing directly under it, e.g. "WIRELESS FEATURES" followed by Label: Value rows.
          <div key={i} className="bg-zinc-50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-zinc-600">
            <dt>{s.label}</dt>
          </div>
        ) : (
          <div key={i} className="px-4 py-2.5">
            <dd className="whitespace-pre-line text-zinc-900">{s.value}</dd>
          </div>
        ),
      )}
    </dl>
  );
}
