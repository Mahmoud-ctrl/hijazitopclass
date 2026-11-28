import {
  ArrowRight,
  BadgeCheck,
  Cpu,
  Headset,
  HardDrive,
  Laptop,
  MonitorCog,
  PcCase,
  Truck,
  Wrench,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CategoryShowcase } from "@/components/store/home/category-showcase";
import { JsonLd } from "@/components/seo/json-ld";
import { Hero } from "@/components/store/home/hero";
import { HeroSlider } from "@/components/store/home/hero-slider";
import { Rail, RailItem } from "@/components/store/home/rail";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/store/icons";
import { ProductCard, ProductGrid } from "@/components/store/product-card";
import { VisitUs } from "@/components/store/visit-us";
import { categoryTree } from "@/lib/categories";
import { getCategories, getStorefront } from "@/lib/data";
import { siteImage } from "@/lib/images";
import { site, whatsappLink } from "@/lib/site";
import { storeJsonLd } from "@/lib/structured-data";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** "slider" tries the new image slider; "classic" is the original single-image hero. */
const HERO_STYLE: "slider" | "classic" = "slider";

const PERKS = [
  { icon: Truck, title: "Cash on delivery", text: "Pay when it arrives" },
  { icon: BadgeCheck, title: "Checked & tested", text: "Before it leaves the shop" },
  { icon: Wrench, title: "Repairs in store", text: "Hardware and software" },
  { icon: Headset, title: "Real support", text: "Advice before and after you buy" },
];

const SERVICES = [
  { icon: Wrench, title: "Hardware repair", text: "Screens, keyboards, charging ports, boards, overheating" },
  { icon: MonitorCog, title: "Software & OS", text: "Windows install, virus removal, drivers, speed-ups" },
  { icon: PcCase, title: "Custom PC builds", text: "Gaming and workstation rigs, built and stress-tested" },
  { icon: Cpu, title: "Upgrades", text: "RAM, SSD, GPU and CPU upgrades for a second life" },
  { icon: HardDrive, title: "Data recovery", text: "Files back from failing drives and memory cards" },
  { icon: Laptop, title: "Used & refurbished", text: "Checked machines at honest prices" },
];

export default async function HomePage() {
  const [categories, store] = await Promise.all([getCategories(), getStorefront()]);
  const banner = siteImage("banner");
  const repairImg = siteImage("promo-repair");
  const tree = categoryTree(categories);
  const repairLink = whatsappLink("Hi Top Class, I need a repair for my device:");
  const hello = whatsappLink("Hi Top Class!");

  return (
    <>
      <JsonLd data={storeJsonLd()} />
      {HERO_STYLE === "slider" ? <HeroSlider /> : <Hero />}

      {/* Perks */}
      <section className="mx-auto max-w-7xl px-4 pt-3 sm:px-6 sm:pt-4">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[2rem] bg-zinc-200/80 ring-1 ring-zinc-200/80 lg:grid-cols-4">
          {PERKS.map((p) => (
            <div key={p.title} className="flex items-center gap-3 bg-white p-4 sm:p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-400/25 text-ink-950">
                <p.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold">{p.title}</p>
                <p className="text-xs text-zinc-500 sm:text-sm">{p.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      {tree.length > 0 && (
        <Section eyebrow="Browse" title="Shop by category" href="/shop">
          <CategoryShowcase tree={tree} counts={store.categoryCounts} />
        </Section>
      )}

      {/* Deals */}
      {store.deals.length > 0 && (
        <Section eyebrow="Limited stock" title="Hot deals" href="/shop">
          {store.deals.length > 4 ? (
            <Rail label="Hot deals">
              {store.deals.map((p) => (
                <RailItem key={p.id}>
                  <ProductCard product={p} />
                </RailItem>
              ))}
            </Rail>
          ) : (
            <ProductGrid products={store.deals} />
          )}
        </Section>
      )}

      {/* Promo banner */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-ink-950 text-white">
          {banner && <Image src={banner} alt="Laptop on a desk at night" fill sizes="(min-width: 1280px) 1232px, 100vw" className="-z-20 object-cover object-[70%_center]" />}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/10" aria-hidden />
          <div className="max-w-xl px-6 py-14 sm:px-12 sm:py-20">
            <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-brand-400">
              <span className="h-px w-8 bg-brand-400" /> Work · Study · Create
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold leading-[1.05] tracking-tight sm:text-5xl">A laptop for every budget.</h2>
            <p className="mt-4 max-w-md text-zinc-300">New and refurbished machines, plus honest advice so you get the right one the first time.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop?category=laptops" className="btn-primary h-12 px-7 text-base">
                Shop laptops <ArrowRight className="h-4 w-4" />
              </Link>
              {hello && (
                <a href={hello} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-6 font-bold transition hover:bg-white hover:text-ink-950">
                  <WhatsAppIcon className="h-4 w-4" /> Ask us
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Featured */}
      <Section eyebrow="Trending now" title="Top picks" href="/shop">
        {store.featured.length > 0 ? (
          <ProductGrid products={store.featured} />
        ) : (
          <div className="rounded-[2rem] border border-dashed border-zinc-300 bg-white p-12 text-center text-zinc-500">
            New stock is on its way. Follow us on{" "}
            <a href={site.social.instagram} className="font-bold text-zinc-900 underline" target="_blank" rel="noreferrer">
              Instagram
            </a>{" "}
            for the latest arrivals.
          </div>
        )}
      </Section>

      {/* New arrivals */}
      {store.newArrivals.length > 4 && (
        <section className="mt-16 bg-ink-950 py-16 text-white sm:mt-20 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading eyebrow="Fresh drops" title="New arrivals" href="/shop" dark />
            <Rail label="New arrivals">
              {store.newArrivals.map((p) => (
                <RailItem key={p.id}>
                  <ProductCard product={p} />
                </RailItem>
              ))}
            </Rail>
          </div>
        </section>
      )}

      {/* Services */}
      <section id="services" className="mx-auto max-w-7xl scroll-mt-40 px-4 pt-16 sm:px-6 sm:pt-20">
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="relative isolate min-h-80 overflow-hidden rounded-[2rem] bg-ink-900 lg:col-span-2">
            {repairImg && (
              <Image src={repairImg} alt="Repairing a laptop in the workshop" fill sizes="(min-width: 1024px) 40vw, 100vw" className="-z-10 object-cover" />
            )}
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/90 to-transparent" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 p-7 text-white">
              <p className="font-display text-4xl font-extrabold text-brand-400 sm:text-5xl">Repair lab</p>
              <p className="mt-2 max-w-sm text-sm text-zinc-300">Bring your device in for a diagnosis. We tell you the cost before we start.</p>
            </div>
          </div>
          <div className="rounded-[2rem] bg-white p-6 ring-1 ring-zinc-200/80 sm:p-10 lg:col-span-3">
            <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-zinc-500">
              <span className="h-px w-8 bg-brand-500" /> Repair · Software · Hardware
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">We fix it, build it, upgrade it.</h2>
            <div className="mt-8 grid gap-x-6 gap-y-5 sm:grid-cols-2">
              {SERVICES.map((s) => (
                <div key={s.title} className="flex gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink-950 text-brand-400">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-extrabold">{s.title}</p>
                    <p className="text-sm text-zinc-500">{s.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-9">
              {repairLink ? (
                <a href={repairLink} target="_blank" rel="noreferrer" className="btn-dark h-12 px-7 text-base">
                  <WhatsAppIcon className="h-4 w-4" /> Book a repair
                </a>
              ) : (
                <Link href="/contact" className="btn-dark h-12 px-7 text-base">
                  Visit the shop <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Brands */}
      <section className="pt-16 sm:pt-20" aria-label="Brands we carry">
        <p className="text-center text-[11px] font-extrabold uppercase tracking-[0.2em] text-zinc-500">Brands we carry</p>
        <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
          <div className="animate-marquee flex w-max gap-14 pr-14 hover:[animation-play-state:paused]">
            {[...site.brands, ...site.brands].map((b, i) => (
              <span
                key={i}
                aria-hidden={i >= site.brands.length}
                className="font-display text-2xl font-bold text-zinc-400/80 transition hover:text-ink-950 sm:text-3xl"
              >
                {b}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Social */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-brand-400 px-6 py-12 text-ink-950 sm:px-12 sm:py-16">
          <p
            aria-hidden
            className="text-outline-dark pointer-events-none absolute -bottom-8 -right-4 -z-10 select-none font-display text-[7rem] font-extrabold leading-none sm:text-[11rem]"
          >
            FOLLOW
          </p>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em]">Join the community</p>
              <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
                New arrivals and builds land on our socials first.
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href={site.social.tiktok} target="_blank" rel="noreferrer" className="btn-dark h-12 px-6 text-base">
                <TikTokIcon className="h-5 w-5" /> TikTok
              </a>
              <a href={site.social.instagram} target="_blank" rel="noreferrer" className="btn-dark h-12 px-6 text-base">
                <InstagramIcon className="h-5 w-5" /> Instagram
              </a>
              {hello && (
                <a href={hello} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-bold transition hover:bg-ink-950 hover:text-white">
                  <WhatsAppIcon className="h-5 w-5" /> WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Visit */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <VisitUs />
      </section>
    </>
  );
}

function Section({ eyebrow, title, href, children }: { eyebrow: string; title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20">
      <SectionHeading eyebrow={eyebrow} title={title} href={href} />
      {children}
    </section>
  );
}

function SectionHeading({ eyebrow, title, href, dark }: { eyebrow: string; title: string; href: string; dark?: boolean }) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        <p className={`flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em] ${dark ? "text-brand-400" : "text-zinc-500"}`}>
          <span className={`h-px w-8 ${dark ? "bg-brand-400" : "bg-brand-500"}`} /> {eyebrow}
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      </div>
      <Link
        href={href}
        className={`group flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold ring-1 transition ${
          dark ? "text-zinc-200 ring-white/20 hover:bg-white hover:text-ink-950" : "text-zinc-700 ring-zinc-300 hover:bg-ink-950 hover:text-white"
        }`}
      >
        View all <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}
