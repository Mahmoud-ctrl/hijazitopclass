import { Clock, MapPin, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { categoryPath, categoryTree } from "@/lib/categories";
import { getCategories } from "@/lib/data";
import { site, whatsappLink, phoneHref } from "@/lib/site";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "./icons";

export async function Footer() {
  const categories = categoryTree(await getCategories()).slice(0, 7);
  const wa = whatsappLink();

  return (
    <footer className="mt-auto overflow-hidden bg-ink-950 text-zinc-400">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 pb-10 pt-16 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-4">
          <Image src="/brand/logo-light.png" alt={site.fullName} width={220} height={91} className="h-16 w-auto" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed">{site.description}</p>
          <div className="mt-6 flex gap-2">
            <SocialLink href={site.social.instagram} label="Instagram">
              <InstagramIcon className="h-5 w-5" />
            </SocialLink>
            <SocialLink href={site.social.tiktok} label="TikTok">
              <TikTokIcon className="h-5 w-5" />
            </SocialLink>
            {wa && (
              <SocialLink href={wa} label="WhatsApp">
                <WhatsAppIcon className="h-5 w-5" />
              </SocialLink>
            )}
          </div>
        </div>

        <FooterCol title="Categories" className="md:col-span-3">
          {categories.map((c) => (
            <li key={c.id}>
              <Link className="transition hover:text-brand-400" href={categoryPath(c.slug)}>
                {c.name}
              </Link>
            </li>
          ))}
        </FooterCol>

        <FooterCol title="Store" className="md:col-span-2">
          <li><Link className="transition hover:text-brand-400" href="/shop">Shop all</Link></li>
          <li><Link className="transition hover:text-brand-400" href="/#services">Repairs &amp; services</Link></li>
          <li><Link className="transition hover:text-brand-400" href="/cart">Cart</Link></li>
          <li><Link className="transition hover:text-brand-400" href="/contact">Contact</Link></li>
        </FooterCol>

        <FooterCol title="Visit us" className="md:col-span-3">
          <li className="flex gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
            <a href={site.map.url} target="_blank" rel="noreferrer" className="transition hover:text-brand-400">
              {site.address}
            </a>
          </li>
          {site.phone && (
            <li className="flex gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
              <a href={phoneHref} className="transition hover:text-brand-400">{site.phone}</a>
            </li>
          )}
          {site.hours.map((h) => (
            <li key={h.days} className="flex gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
              <span>
                <span className="text-zinc-200">{h.days}</span> · {h.time}
              </span>
            </li>
          ))}
        </FooterCol>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p aria-hidden className="select-none whitespace-nowrap text-center font-display text-[15vw] font-extrabold leading-[0.8] text-white/[0.06] xl:text-[11.5rem]">
          TOP CLASS
        </p>
      </div>
      <div className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-zinc-500 sm:px-6">
          <p>© {site.fullName} · {site.owner}</p>
          <p>
            Built by{" "}
            <a href="https://idevelopit.agency/" target="_blank" rel="noreferrer" className="font-semibold text-zinc-300 transition hover:text-brand-400">
              idevelopit
            </a>
          </p>        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-white">{title}</h3>
      <ul className="mt-5 space-y-3 text-sm">{children}</ul>
    </div>
  );
}

function SocialLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-zinc-300 transition hover:border-brand-400 hover:bg-brand-400 hover:text-ink-950"
    >
      {children}
    </a>
  );
}
