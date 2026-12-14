"use client";
import { Check, Link2, Mail, Send, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FacebookIcon, WhatsAppIcon } from "@/components/store/icons";

const ITEM = "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-zinc-800 hover:bg-zinc-100";

/**
 * The product link with UTM tags, so Analytics shows which share option brought a visitor.
 * The mediums are ones Google Analytics sorts into its Social, Email and Referral channels.
 */
function tagged(link: string, source: string, medium: "social" | "email" | "referral") {
  return `${link}?${new URLSearchParams({ utm_source: source, utm_medium: medium, utm_campaign: "product_share" })}`;
}

/** Phones and tablets get their own share menu (every app they have); computers get a small one here. */
export function ShareButton({ name, slug }: { name: string; slug: string }) {
  // The link being shared while the menu is open.
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const open = url !== null;

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setUrl(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setUrl(null);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function share() {
    if (open) return setUrl(null);
    const link = `${window.location.origin}/products/${slug}`;
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: name, url: tagged(link, "phone_share", "referral") });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // closed the phone's menu
      }
    }
    setCopied(false);
    setUrl(link);
  }

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt("Copy this link:", link); // the browser blocked copying
    }
  }

  const text = encodeURIComponent(name);
  const base = url ?? "";
  const link = (source: string) => encodeURIComponent(tagged(base, source, "social"));
  const nameAnd = (taggedLink: string) => encodeURIComponent(`${name}\n${taggedLink}`);

  return (
    <div ref={root} className="relative shrink-0">
      <button ref={button} type="button" onClick={share} aria-expanded={open} className="btn-ghost">
        <Share2 className="h-4 w-4" /> Share
      </button>

      {url && (
        <div className="animate-menu-in absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-zinc-200 bg-white p-2 shadow-[0_24px_48px_-16px_rgba(10,10,11,0.3)]">
          {/* Choosing an app opens it, so close the menu. */}
          <div onClick={(e) => (e.target as HTMLElement).closest("a") && setUrl(null)}>
            <a href={`https://wa.me/?text=${nameAnd(tagged(base, "whatsapp", "social"))}`} target="_blank" rel="noreferrer" className={ITEM}>
              <WhatsAppIcon className="h-5 w-5 text-green-600" /> WhatsApp
            </a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${link("facebook")}`} target="_blank" rel="noreferrer" className={ITEM}>
              <FacebookIcon className="h-5 w-5 text-[#0866ff]" /> Facebook
            </a>
            <a href={`https://t.me/share/url?url=${link("telegram")}&text=${text}`} target="_blank" rel="noreferrer" className={ITEM}>
              <Send className="h-5 w-5 text-sky-500" /> Telegram
            </a>
            <a href={`mailto:?subject=${text}&body=${nameAnd(tagged(base, "email", "email"))}`} className={ITEM}>
              <Mail className="h-5 w-5 text-zinc-500" /> Email
            </a>
          </div>
          <button type="button" onClick={() => copy(tagged(url, "copy_link", "referral"))} className={`${ITEM} mt-1 border-t border-zinc-100`}>
            {copied ? <Check className="h-5 w-5 text-green-600" /> : <Link2 className="h-5 w-5 text-zinc-500" />}
            <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
