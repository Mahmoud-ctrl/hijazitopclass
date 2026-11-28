import { Phone, Truck, Wrench } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { categoryTree } from "@/lib/categories";
import { getCategories, getStorefront } from "@/lib/data";
import { categoryImage } from "@/lib/images";
import { site, whatsappLink, phoneHref } from "@/lib/site";
import { CartButton } from "./cart-button";
import { CategoryMenu, type MenuCategory } from "./category-menu";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "./icons";
import { MobileMenu } from "./mobile-menu";
import { SearchBox } from "./search-box";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop all" },
  { href: "/shop?category=laptops", label: "Laptops" },
  { href: "/shop?category=desktop-pcs", label: "Gaming PCs" },
  { href: "/shop?category=computer-parts", label: "Computer parts" },
  { href: "/contact", label: "Contact" },
];

export async function Header() {
  const [categories, { categoryCounts }] = await Promise.all([getCategories(), getStorefront()]);
  const tree = categoryTree(categories);
  const count = (id: string) => categoryCounts[id] ?? 0;
  const menu: MenuCategory[] = tree.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: categoryImage(c),
    count: count(c.id) + c.children.reduce((n, k) => n + count(k.id), 0),
    children: c.children.map((k) => ({ id: k.id, name: k.name, slug: k.slug, image: categoryImage(k), count: count(k.id) })),
  }));
  const wa = whatsappLink("Hi Top Class!");

  return (
    <header className="sticky top-0 z-40">
      {/* Announcement bar */}
      <div className="bg-ink-950 text-[13px] text-zinc-300">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <p className="flex items-center gap-2 truncate">
            <Truck className="h-3.5 w-3.5 shrink-0 text-brand-400" />
            <span className="truncate">
              <span className="font-semibold text-white">Cash on delivery</span> across Lebanon · Repairs &amp; upgrades in store
            </span>
          </p>
          <div className="hidden items-center gap-4 sm:flex">
            {site.phone && (
              <a href={phoneHref} className="flex items-center gap-1.5 hover:text-brand-400">
                <Phone className="h-3.5 w-3.5" /> {site.phone}
              </a>
            )}
            <a href={site.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="hover:text-brand-400">
              <InstagramIcon className="h-4 w-4" />
            </a>
            <a href={site.social.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok" className="hover:text-brand-400">
              <TikTokIcon className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-zinc-200/80 bg-white lg:bg-white/90 lg:backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-4 px-4 sm:gap-8 sm:px-6">
          <Link href="/" className="shrink-0" aria-label={`${site.fullName} home`}>
            <Image src="/brand/logo.png" alt={site.fullName} width={150} height={62} priority className="h-11 w-auto sm:h-12" />
          </Link>

          <SearchBox className="hidden flex-1 lg:block" />

          <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:ml-0">
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                className="hidden items-center gap-2 rounded-full border border-zinc-200 px-4 py-2 text-sm font-semibold transition hover:border-green-500 hover:text-green-700 md:flex"
              >
                <WhatsAppIcon className="h-4 w-4 text-green-600" /> WhatsApp
              </a>
            )}
            <Link
              href="/#services"
              className="hidden items-center gap-2 rounded-full border border-zinc-200 px-4 py-2 text-sm font-semibold transition hover:border-ink-900 md:flex"
            >
              <Wrench className="h-4 w-4" /> Repairs
            </Link>
            <CartButton />
            <MobileMenu
              categories={menu}
              whatsapp={wa}
              phone={site.phone}
              instagram={site.social.instagram}
              tiktok={site.social.tiktok}
            />
          </div>
        </div>

        {/* Search row (mobile) */}
        <div className="px-4 pb-3 sm:px-6 lg:hidden">
          <SearchBox placeholder="Search products…" />
        </div>

        {/* Nav row (desktop) */}
        <div className="hidden border-t border-zinc-100 lg:block">
          <div className="mx-auto flex h-12 max-w-7xl items-center gap-6 px-6">
            <CategoryMenu categories={menu} />
            <nav className="flex items-center gap-1">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="rounded-full px-3 py-1.5 text-sm font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900">
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
