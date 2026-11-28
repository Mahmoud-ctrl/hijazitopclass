/**
 * Store details shown across the site.
 * Fill in the TODO values; everything else reads from here.
 */
/**
 * The live address, used for link previews (WhatsApp, Facebook...). Set
 * NEXT_PUBLIC_SITE_URL to your domain, e.g. https://topclass.example. On Vercel
 * the production URL is picked up automatically.
 */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  "http://localhost:3000";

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

  // TODO: put the real numbers here. WhatsApp must be digits only with country code, e.g. "96170123456".
  phone: "",
  whatsapp: "",
  email: "",

  // TODO: confirm the address and hours.
  address: "Top Class Technology, Lebanon",
  hours: [
    { days: "Monday – Saturday", time: "9:00 AM – 8:00 PM" },
    { days: "Sunday", time: "Closed" },
  ],

  map: {
    url: "https://maps.app.goo.gl/U3pohj7ivEm6fkCm6",
    lat: 33.5187787,
    lng: 35.3671864,
  },

  // Shown in the "Brands we carry" strip on the home page. Edit to match your stock.
  brands: ["ASUS", "Lenovo", "HP", "Dell", "MSI", "Acer", "NVIDIA", "AMD", "Intel", "Samsung", "Logitech", "Kingston"],

  social: {
    tiktok: "https://www.tiktok.com/@topclasscomputer",
    instagram: "https://www.instagram.com/_top_class7",
  },
} as const;

export const mapEmbedUrl = `https://maps.google.com/maps?q=${site.map.lat},${site.map.lng}&z=16&output=embed`;

export function whatsappLink(text?: string) {
  if (!site.whatsapp) return null;
  const q = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${site.whatsapp}${q}`;
}
