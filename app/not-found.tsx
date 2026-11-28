import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-ink-950 px-4 py-24 text-center text-white">
      <p className="font-display text-7xl font-bold text-brand-400">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-zinc-400">The page you&apos;re looking for doesn&apos;t exist or was moved.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn-primary">Home</Link>
        <Link href="/shop" className="inline-flex items-center rounded-lg border border-white/15 px-5 py-2.5 text-sm font-semibold hover:bg-white/10">
          Shop
        </Link>
      </div>
    </main>
  );
}
