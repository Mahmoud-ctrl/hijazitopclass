"use client";
import { ExternalLink, LayoutDashboard, LogOut, Package, ReceiptText, Tags } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { signOut } from "@/app/admin/actions";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ReceiptText },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
];

export function AdminSidebar() {
  return (
    <aside className="flex shrink-0 flex-col bg-ink-950 text-zinc-300 md:sticky md:top-0 md:h-screen md:w-60">
      <div className="flex items-center justify-between px-5 py-4 md:block">
        <Link href="/admin">
          <Image src="/brand/logo-light.png" alt="Top Class" width={120} height={50} className="h-10 w-auto" />
        </Link>
        <p className="hidden text-xs uppercase tracking-wider text-zinc-500 md:mt-2 md:block">Admin</p>
      </div>
      {/* The pathname is only known per request, so highlight the active link once it is. */}
      <Suspense fallback={<NavLinks pathname={null} />}>
        <ActiveNavLinks />
      </Suspense>
      <div className="hidden space-y-1 border-t border-white/5 p-3 md:block">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-white/5 hover:text-white">
          <ExternalLink className="h-4 w-4" /> View store
        </Link>
        <form action={signOut}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-white/5 hover:text-white">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible">
      {NAV.map((n) => {
        const active = pathname !== null && (n.exact ? pathname === n.href : pathname.startsWith(n.href));
        return (
          <Link
            key={n.href}
            href={n.href}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              active ? "bg-brand-400 text-ink-950" : "hover:bg-white/5 hover:text-white"
            }`}
          >
            <n.icon className="h-4 w-4" />
            {n.label}
          </Link>
        );
      })}
      <form action={signOut} className="md:hidden">
        <button type="submit" className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-white/5">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </form>
    </nav>
  );
}
