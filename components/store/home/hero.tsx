import { ArrowRight, ArrowUpRight, Cpu, PcCase, Wrench } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { siteImage } from "@/lib/images";
import { whatsappLink } from "@/lib/site";

const QUICK = [
  { href: "/shop?category=laptops", label: "Laptops" },
  { href: "/shop?category=desktop-pcs", label: "Gaming PCs" },
  { href: "/shop?category=computer-parts", label: "PC parts" },
  { href: "/shop?category=monitors", label: "Monitors" },
];

export function Hero() {
  const hero = siteImage("hero");
  const build = siteImage("promo-build");
  const repair = siteImage("promo-repair");
  const buildLink = whatsappLink("Hi Top Class! I'd like a custom PC build. My budget is:");
  const repairLink = whatsappLink("Hi Top Class, I need a repair for my device:");

  return (
    <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="grid gap-3 sm:gap-4 lg:h-[640px] lg:grid-cols-12 lg:grid-rows-2">
        {/* Main tile */}
        <div className="relative isolate flex min-h-[600px] flex-col overflow-hidden rounded-[2rem] bg-ink-950 text-white lg:col-span-8 lg:row-span-2 lg:min-h-0">
          {hero ? (
            <Image src={hero} alt="Gaming PC setup with RGB lighting" fill priority sizes="(min-width: 1024px) 66vw, 100vw" className="-z-20 object-cover object-[70%_center]" />
          ) : (
            <div className="bg-dots absolute inset-0 -z-20" aria-hidden />
          )}
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/10 lg:bg-gradient-to-r lg:from-ink-950 lg:via-ink-950/75 lg:to-transparent" aria-hidden />
          <div className="absolute -left-24 -top-24 -z-10 h-80 w-80 rounded-full bg-brand-400/25 blur-3xl" aria-hidden />

          <p
            aria-hidden
            className="text-outline pointer-events-none absolute -bottom-6 left-4 -z-10 select-none whitespace-nowrap font-display text-[6.5rem] font-extrabold leading-none sm:text-[9rem] lg:text-[10.5rem]"
          >
            TOP CLASS
          </p>

          <div className="mt-auto max-w-xl p-6 sm:p-10 lg:my-auto">
            <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-200 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-400" /> Computers · Parts · Repairs
            </p>
            <h1 className="animate-rise mt-5 font-display text-[2.6rem] font-bold leading-[1.02] tracking-tight [animation-delay:80ms] sm:text-6xl lg:text-[4.25rem]">
              Power up
              <br />
              your <span className="text-brand-400">setup.</span>
            </h1>
            <p className="animate-rise mt-5 max-w-md text-base leading-relaxed text-zinc-300 [animation-delay:160ms] sm:text-lg">
              Gaming rigs, laptops and every part in between. Picked, tested and supported by the Top Class team.
            </p>
            <div className="animate-rise mt-8 flex flex-wrap gap-3 [animation-delay:240ms]">
              <Link href="/shop" className="btn-primary h-12 px-7 text-base">
                Shop now <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={buildLink ?? "/contact"}
                {...(buildLink ? { target: "_blank", rel: "noreferrer" } : {})}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-6 text-base font-bold transition hover:bg-white hover:text-ink-950"
              >
                Build my PC
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <Link
                  key={q.href}
                  href={q.href}
                  className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-zinc-200 backdrop-blur transition hover:bg-brand-400 hover:text-ink-950"
                >
                  {q.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Custom builds tile */}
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

        {/* Repairs tile */}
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
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur">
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
