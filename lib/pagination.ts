/** Page numbers to show: the first, the last and two either side of the current page. */
export function pageList(page: number, pageCount: number): (number | "gap")[] {
  const shown = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pageCount])]
    .filter((n) => n >= 1 && n <= pageCount)
    .sort((a, b) => a - b);
  return shown.flatMap((n, i) => (i > 0 && n - shown[i - 1] > 1 ? ["gap" as const, n] : [n]));
}

type Param = string | string[] | undefined;
const first = (v: Param) => (Array.isArray(v) ? v[0] : v) ?? "";

/** The search and page number in an admin products URL. */
export function productListParams(params: Record<string, Param>) {
  const page = Number(first(params.page));
  return {
    q: first(params.q).replace(/[,()*%\\:"']/g, " ").trim(),
    page: Number.isSafeInteger(page) && page >= 1 && page <= 10_000 ? page : 1,
  };
}

/** "?q=...&page=..." for that search and page, or "" for the plain first page. */
export function productListQuery({ q, page }: { q: string; page: number }) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  return params.size ? `?${params}` : "";
}
