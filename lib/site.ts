/**
 * Store details shown across the site.
 * Fill in the TODO values; everything else reads from here.
 */
/**
 * The live address, used for link previews, the sitemap, robots.txt and
 * llms.txt. NEXT_PUBLIC_SITE_URL overrides it (e.g. for a staging copy).
 */
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://topclasshijazi.com";

export const site = {
  url: siteUrl.replace(/\/$/, ""),
  name: "Top Class",
  fullName: "Top Class Computer & Electronics",
  owner: "Hijazi",
  tagline: "Computers, parts & repairs, built for performance.",
  description:
    "Laptops, desktops, components, monitors and accessories, plus professional software and hardware repair.",

  // Prices are stored as plain numbers in Supabase and shown in this currency.
  currency: "USD",
  locale: "en-US",
  timeZone: "Asia/Beirut",

  // Phone as shown on the site. WhatsApp is digits only with the country code (961 = Lebanon).
  phone: "+961 70 643 459",
  whatsapp: "96170643459",
  // No email yet; leave empty and it stays hidden everywhere.
  email: "",

  // TODO: confirm the address and hours.
  address: "Top Class Technology, Lebanon",
  hours: [
    { days: "Monday – Saturday", time: "9:00 AM – 8:00 PM" },
    { days: "Sunday", time: "Closed" },
  ],
  // The same hours for Google (24h clock). Keep in sync with `hours` above.
  openingHours: [{ days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "20:00" }],
  country: "LB",

  map: {
    url: "https://maps.app.goo.gl/U3pohj7ivEm6fkCm6",
    lat: 33.5187787,
    lng: 35.3671864,
  },

  // Shown in the "Brands we carry" strip on the home page. Edit to match your stock.
  brands: ["ASUS", "Lenovo", "HP", "Dell", "MSI", "Acer", "NVIDIA", "AMD", "Intel", "Samsung", "Logitech", "Kingston"],

  // Google Tag Manager container. Loaded on store pages in production only.
  gtmId: "GTM-M7T5NFSL",

  social: {
    tiktok: "https://www.tiktok.com/@topclasscomputer",
    instagram: "https://www.instagram.com/_top_class7",
  },
} as const;

export const mapEmbedUrl = `https://maps.google.com/maps?q=${site.map.lat},${site.map.lng}&z=16&output=embed`;

/** Full URL for a path on this site, e.g. absoluteUrl("/shop") or an image path. */
export function absoluteUrl(path: string) {
  return /^https?:\/\//.test(path) ? path : `${site.url}${path.startsWith("/") ? "" : "/"}${path}`;
}

/** tel: link for the phone number (spaces removed so every phone dials it). */
export const phoneHref = `tel:${site.phone.replace(/[^\d+]/g, "")}`;

export function whatsappLink(text?: string) {
  if (!site.whatsapp) return null;
  const q = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${site.whatsapp}${q}`;
}
