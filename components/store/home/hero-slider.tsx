import { ArrowUpRight, Cpu, PcCase, Wrench } from "lucide-react";
import Image from "next/image";
import { siteImage } from "@/lib/images";
import { whatsappLink } from "@/lib/site";
import { HeroSlides, type HeroSlide } from "./hero-slides";

/**
 * Slider version of the home hero. The original single-image hero is kept in
 * hero.tsx; switch between them with HERO_STYLE in app/(store)/page.tsx.
 * Edit the slides below: images come from /public/images.
 */
export function HeroSlider() {
  const build = siteImage("promo-build");
  const repair = siteImage("promo-repair");
  const buildLink = whatsappLink("Hi Top Class! I'd like a custom PC build. My budget is:");
  const repairLink = whatsappLink("Hi Top Class, I need a repair for my device:");
  const buildCta = { href: buildLink ?? "/contact", label: "Build my PC", external: Boolean(buildLink) };

  const slides: HeroSlide[] = [
    {
      id: "setup",
      image: siteImage("hero"),
      imageAlt: "Gaming PC setup with RGB lighting",
      eyebrow: "Computers · Parts · Repairs",
      title: ["Power up", "your", "setup."],
      text: "Gaming rigs, laptops and every part in between. Picked, tested and supported by the Top Class team.",
      primary: { href: "/shop", label: "Shop now" },
      secondary: buildCta,
    },
    {
      id: "laptops",
      image: siteImage("cat-laptops"),
      imageAlt: "Laptop with a glowing keyboard",
      eyebrow: "Laptops",
      title: ["Work, study", "or", "play."],
      text: "New and refurbished laptops for every budget, with honest advice so you get the right one the first time.",
      primary: { href: "/shop?category=laptops", label: "Shop laptops" },
    },
    {
      id: "gaming",
      image: siteImage("cat-desktop-pcs"),
      imageAlt: "Gaming desktop and monitor setup",
      eyebrow: "Gaming PCs",
      title: ["Built to", "", "win."],
      text: "Ready-to-go gaming desktops, or tell us your budget and we'll build and stress-test one for you.",
      primary: { href: "/shop?category=desktop-pcs", label: "Shop gaming PCs" },
      secondary: buildCta,
    },
    {
      id: "parts",
      image: siteImage("cat-graphics-cards"),
      imageAlt: "Graphics card close-up",
      eyebrow: "PC parts",
      title: ["Upgrade", "what's", "inside."],
      text: "Graphics cards, processors, RAM and SSDs. We can fit them in store too.",
      primary: { href: "/shop?category=computer-parts", label: "Shop PC parts" },
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="grid gap-3 sm:gap-4 lg:h-[640px] lg:grid-cols-12 lg:grid-rows-2">
        <HeroSlides slides={slides} />

        {/* Custom builds tile (same as the classic hero) */}
        <a
          href={buildLink ?? "/contact"}
          {...(buildLink ? { target: "_blank", rel: "noreferrer" } : {})}
          className="group relative flex min-h-[260px] overflow-hidden rounded-[2rem] bg-brand-400 text-ink-950 lg:col-span-4 lg:min-h-0"
        >
          <div className="relative z-10 flex w-[62%] flex-col p-6 sm:p-7">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em]">Custom builds</p>
            <h2 className="mt-2 font-display text-xl font-bold leading-tight sm:text-[1.4rem]">Your budget.<br />Your dream PC.</h2>
            <p className="mt-2 text-sm font-medium text-ink-950/70">We pick the parts, build it and test it.</p>
            <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-extrabold">
              Start a build <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </div>
          <div className="absolute inset-y-3 right-3 w-[36%] overflow-hidden rounded-[1.5rem] bg-ink-950">
            {build ? (
              <Image src={build} alt="Inside a custom-built PC" fill sizes="(min-width: 1024px) 14vw, 40vw" className="object-cover transition duration-700 group-hover:scale-110" />
            ) : (
              <PcCase className="absolute inset-0 m-auto h-1/2 w-1/2 text-brand-400" strokeWidth={1} />
            )}
          </div>
        </a>

        {/* Repairs tile (same as the classic hero) */}
        <a
          href={repairLink ?? "#services"}
          {...(repairLink ? { target: "_blank", rel: "noreferrer" } : {})}
          className="group relative isolate flex min-h-[260px] flex-col overflow-hidden rounded-[2rem] bg-ink-800 p-6 text-white sm:p-7 lg:col-span-4 lg:min-h-0"
        >
          {repair ? (
            <Image src={repair} alt="Technician repairing a laptop" fill sizes="(min-width: 1024px) 33vw, 100vw" className="-z-20 object-cover transition duration-700 group-hover:scale-105" />
          ) : (
            <Cpu className="absolute -right-6 -top-6 -z-20 h-48 w-48 text-white/5" strokeWidth={1} />
          )}
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/60 to-ink-950/10" aria-hidden />
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink-950/50 lg:bg-white/15 lg:backdrop-blur">
            <Wrench className="h-5 w-5 text-brand-400" />
          </span>
          <div className="mt-auto">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-400">Repair lab</p>
            <h2 className="mt-1 font-display text-2xl font-bold leading-tight">Fixed fast. Fixed right.</h2>
            <p className="mt-1 flex items-center justify-between gap-2 text-sm text-zinc-300">
              Screens, batteries, boards, software
              <ArrowUpRight className="h-5 w-5 shrink-0 text-white transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </p>
          </div>
        </a>
      </div>
    </section>
  );
}
