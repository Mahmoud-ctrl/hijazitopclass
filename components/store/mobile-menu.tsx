"use client";
import { categoryPath } from "@/lib/categories";
import { ChevronDown, Home, Menu, Phone, ShoppingBag, Store, Wrench, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { MenuCategory } from "./category-menu";
import { CategoryIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from "./icons";

const LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shop", label: "Shop all", icon: ShoppingBag },
  { href: "/#services", label: "Repairs & services", icon: Wrench },
  { href: "/contact", label: "Contact & visit", icon: Store },
];

const subscribe = () => () => {};

/** Slide-in menu for phones and tablets. */
export function MobileMenu({
  categories,
  whatsapp,
  phone,
  instagram,
  tiktok,
}: {
  categories: MenuCategory[];
  whatsapp: string | null;
  phone: string;
  instagram: string;
  tiktok: string;
}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  // The drawer is portalled to <body>, which only exists in the browser.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  // Lock page scroll and listen for Escape while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  const drawer = (
    <div className={`fixed inset-0 z-[60] lg:hidden ${open ? "" : "pointer-events-none"}`} inert={!open}>
      <div onClick={close} className={`absolute inset-0 bg-ink-950/60 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />
      <nav
        aria-label="Main menu"
        // Links inside navigate, so close the drawer.
        onClick={(e) => (e.target as HTMLElement).closest("a") && close()}
        className={`absolute inset-y-0 right-0 flex w-[min(90vw,24rem)] flex-col bg-[#f3f3f0] shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 pb-1 pt-4">
          <span className="font-display text-lg font-bold tracking-tight">Menu</span>
          <button
            type="button"
            onClick={close}
            aria-label="Close menu"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-zinc-700 ring-1 ring-zinc-200 transition hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
          <ul className="grid grid-cols-2 gap-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                 
                  className="flex h-full flex-col gap-2 rounded-2xl bg-white p-3.5 text-sm font-bold text-zinc-900 ring-1 ring-zinc-200 transition active:scale-[0.98]"
                >
                  <l.icon className="h-5 w-5 text-brand-600" />
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <p className="mt-6 px-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Categories</p>
          <ul className="mt-2 overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-200">
            {categories.map((c) => {
              const isOpen = expanded === c.id;
              return (
                <li key={c.id} className="border-b border-zinc-100 last:border-0">
                  <div className="flex items-center">
                    <Link
                      href={categoryPath(c.slug)}
                     
                      className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5"
                    >
                      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink-950 text-brand-400">
                        {c.image ? (
                          <Image src={c.image} alt="" fill sizes="40px" className="object-cover" />
                        ) : (
                          <CategoryIcon slug={c.slug} className="h-5 w-5" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-zinc-900">{c.name}</span>
                        {c.count > 0 && <span className="block text-xs text-zinc-500">{c.count} {c.count === 1 ? "product" : "products"}</span>}
                      </span>
                    </Link>
                    {c.children.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : c.id)}
                        aria-expanded={isOpen}
                        aria-label={`${isOpen ? "Hide" : "Show"} ${c.name} subcategories`}
                       
                        className="mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100"
                      >
                        <ChevronDown className={`h-5 w-5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                    )}
                  </div>
                  {isOpen && (
                    <div className="grid grid-cols-2 gap-1.5 px-3 pb-3">
                      {c.children.map((k) => (
                        <Link
                          key={k.id}
                          href={categoryPath(k.slug)}
                          className="truncate rounded-xl bg-zinc-100 px-3 py-2 text-[13px] font-semibold text-zinc-700 transition active:bg-brand-400"
                        >
                          {k.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="space-y-3 border-t border-zinc-200 bg-white px-4 py-4">
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
             
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-green-600 text-sm font-bold text-white transition hover:bg-green-700"
            >
              <WhatsAppIcon className="h-5 w-5" /> Chat on WhatsApp
            </a>
          )}
          <div className="flex items-center justify-center gap-2">
            {phone && (
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-zinc-700 ring-1 ring-zinc-200">
                <Phone className="h-4 w-4" /> {phone}
              </a>
            )}
            <a href={instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-700 ring-1 ring-zinc-200">
              <InstagramIcon className="h-4 w-4" />
            </a>
            <a href={tiktok} target="_blank" rel="noreferrer" aria-label="TikTok" className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-700 ring-1 ring-zinc-200">
              <TikTokIcon className="h-4 w-4" />
            </a>
          </div>
        </div>
      </nav>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-zinc-100 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>
      {mounted && createPortal(drawer, document.body)}
    </>
  );
}
