"use client";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export type HeroSlide = {
  id: string;
  image: string | null;
  imageAlt: string;
  eyebrow: string;
  /** Two lines: [first line, second line before the gold word, gold word]. */
  title: [string, string, string];
  text: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string; external?: boolean };
};

const INTERVAL = 6000;

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const prefersReducedMotion = () => window.matchMedia(MOTION_QUERY).matches;
const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia(MOTION_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** The big hero tile as an auto-playing slider. Pauses on hover, focus and when the tab is hidden. */
export function HeroSlides({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useSyncExternalStore(subscribeMotion, prefersReducedMotion, () => false);
  const touchX = useRef<number | null>(null);
  const count = slides.length;

  // Only the current and next slide's photos are loaded; the rest load as the slider reaches them.
  const [loaded, setLoaded] = useState(() => new Set([0, 1 % Math.max(count, 1)]));
  const go = useCallback(
    (i: number) => {
      const next = ((i % count) + count) % count;
      setIndex(next);
      setLoaded((prev) => (prev.has(next) && prev.has((next + 1) % count) ? prev : new Set([...prev, next, (next + 1) % count])));
    },
    [count],
  );

  // Auto-advance. Restarts whenever the slide changes, so a manual pick gets a full turn.
  useEffect(() => {
    if (paused || reduced || count < 2) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [index, paused, reduced, count, go]);

  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const playing = !paused && !reduced && count > 1;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
      className="relative isolate flex min-h-[600px] flex-col overflow-hidden rounded-[2rem] bg-ink-950 text-white lg:col-span-8 lg:row-span-2 lg:min-h-0"
    >
      {/* Images cross-fade; the active one slowly zooms in. */}
      {slides.map((s, i) => (
        <div
          key={s.id}
          aria-hidden={i !== index}
          className={`absolute inset-0 -z-20 transition-opacity duration-1000 ease-out ${i === index ? "opacity-100" : "opacity-0"}`}
        >
          {s.image && loaded.has(i) ? (
            <Image
              src={s.image}
              alt={s.imageAlt}
              fill
              priority={i === 0}
              sizes="(min-width: 1024px) 66vw, 100vw"
              className={`object-cover object-[70%_center] transition-transform duration-[7000ms] ease-out ${
                i === index && !reduced ? "lg:scale-110" : "scale-100"
              }`}
            />
          ) : s.image ? null : (
            <div className="bg-dots absolute inset-0" />
          )}
        </div>
      ))}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/10 lg:bg-gradient-to-r lg:from-ink-950 lg:via-ink-950/75 lg:to-transparent" aria-hidden />
      <div className="absolute -left-24 -top-24 -z-10 hidden h-80 w-80 rounded-full bg-brand-400/25 blur-3xl lg:block" aria-hidden />

      <p
        aria-hidden
        className="text-outline pointer-events-none absolute -bottom-6 left-4 -z-10 select-none whitespace-nowrap font-display text-[6.5rem] font-extrabold leading-none sm:text-[9rem] lg:text-[10.5rem]"
      >
        TOP CLASS
      </p>

      {/* Text: re-keyed per slide so it animates in each time. */}
      <div className="mt-auto max-w-xl p-6 pb-24 sm:p-10 sm:pb-28 lg:my-auto">
        {slides.map(
          (s, i) =>
            i === index && (
              <div key={s.id} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${count}`}>
                <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-ink-950/40 px-3 py-1.5 text-xs font-semibold text-zinc-200 lg:bg-white/5 lg:backdrop-blur">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-400" /> {s.eyebrow}
                </p>
                {i === 0 ? (
                  <h1 className={TITLE}>
                    <SlideTitle title={s.title} />
                  </h1>
                ) : (
                  <h2 className={TITLE}>
                    <SlideTitle title={s.title} />
                  </h2>
                )}
                <p className="animate-rise mt-5 max-w-md text-base leading-relaxed text-zinc-300 [animation-delay:160ms] sm:text-lg">{s.text}</p>
                <div className="animate-rise mt-8 flex flex-wrap gap-3 [animation-delay:240ms]">
                  <Link href={s.primary.href} className="btn-primary h-12 px-7 text-base">
                    {s.primary.label} <ArrowRight className="h-4 w-4" />
                  </Link>
                  {s.secondary && (
                    <a
                      href={s.secondary.href}
                      {...(s.secondary.external ? { target: "_blank", rel: "noreferrer" } : {})}
                      className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-6 text-base font-bold transition hover:bg-white hover:text-ink-950"
                    >
                      {s.secondary.label}
                    </a>
                  )}
                </div>
              </div>
            ),
        )}
      </div>

      {/* Controls */}
      {count > 1 && (
        <div className="absolute inset-x-6 bottom-6 flex items-center justify-between gap-4 sm:inset-x-10 sm:bottom-8">
          <div className="flex items-center gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show slide ${i + 1}: ${s.eyebrow}`}
                aria-current={i === index}
                className={`relative h-1.5 overflow-hidden rounded-full bg-white/25 transition-all duration-300 hover:bg-white/40 ${
                  i === index ? "w-12" : "w-6"
                }`}
              >
                {i === index && (
                  <span
                    key={`${s.id}-${playing}`}
                    className={`absolute inset-y-0 left-0 rounded-full bg-brand-400 ${playing ? "animate-hero-progress" : "w-full"}`}
                    style={playing ? { animationDuration: `${INTERVAL}ms` } : undefined}
                  />
                )}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <ArrowButton label="Previous slide" onClick={() => go(index - 1)}>
              <ChevronLeft className="h-5 w-5" />
            </ArrowButton>
            <ArrowButton label="Next slide" onClick={() => go(index + 1)}>
              <ChevronRight className="h-5 w-5" />
            </ArrowButton>
          </div>
        </div>
      )}
    </div>
  );
}

const TITLE =
  "animate-rise mt-5 font-display text-[2.6rem] font-bold leading-[1.02] tracking-tight [animation-delay:80ms] sm:text-6xl lg:text-[4.25rem]";

function SlideTitle({ title: [first, second, gold] }: { title: [string, string, string] }) {
  return (
    <>
      {first}
      <br />
      {second && `${second} `}
      <span className="text-brand-400">{gold}</span>
    </>
  );
}

function ArrowButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-ink-950/40 transition hover:bg-white lg:bg-white/5 lg:backdrop-blur lg:hover:bg-white hover:text-ink-950"
    >
      {children}
    </button>
  );
}
