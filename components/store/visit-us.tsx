import { Clock, ExternalLink, MapPin, Phone } from "lucide-react";
import { mapEmbedUrl, site, whatsappLink, phoneHref } from "@/lib/site";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "./icons";

export function VisitUs() {
  const wa = whatsappLink("Hi Top Class! I have a question.");
  return (
    <div className="grid overflow-hidden rounded-[2rem] bg-white ring-1 ring-zinc-200/80 lg:grid-cols-5">
      <div className="p-8 lg:col-span-2 lg:p-10">
        <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-zinc-500"><span className="h-px w-8 bg-brand-500" /> Visit the shop</p>
        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">Come by, or message us</h2>
        <ul className="mt-6 space-y-4 text-sm text-zinc-700">
          <li className="flex gap-3">
            <MapPin className="h-5 w-5 shrink-0 text-brand-500" />
            <span>{site.address}</span>
          </li>
          {site.phone && (
            <li className="flex gap-3">
              <Phone className="h-5 w-5 shrink-0 text-brand-500" />
              <a href={phoneHref} className="hover:underline">{site.phone}</a>
            </li>
          )}
          <li className="flex gap-3">
            <Clock className="h-5 w-5 shrink-0 text-brand-500" />
            <div>
              {site.hours.map((h) => (
                <p key={h.days}>
                  <span className="font-medium text-zinc-900">{h.days}:</span> {h.time}
                </p>
              ))}
            </div>
          </li>
        </ul>
        <div className="mt-8 flex flex-wrap gap-2">
          <a href={site.map.url} target="_blank" rel="noreferrer" className="btn-dark">
            <ExternalLink className="h-4 w-4" /> Directions
          </a>
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="btn-ghost">
              <WhatsAppIcon className="h-4 w-4 text-green-600" /> WhatsApp
            </a>
          )}
          <a href={site.social.instagram} target="_blank" rel="noreferrer" className="btn-ghost" aria-label="Instagram">
            <InstagramIcon className="h-4 w-4" />
          </a>
          <a href={site.social.tiktok} target="_blank" rel="noreferrer" className="btn-ghost" aria-label="TikTok">
            <TikTokIcon className="h-4 w-4" />
          </a>
        </div>
      </div>
      <iframe
        title="Map to Top Class"
        src={mapEmbedUrl}
        className="h-80 w-full border-0 lg:col-span-3 lg:h-full lg:min-h-96"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}
