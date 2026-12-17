import { categoryPath, categoryTree } from "@/lib/categories";
import { conditionLabel } from "@/lib/conditions";
import { getCatalogIndex } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { absoluteUrl, site, whatsappLink } from "@/lib/site";
import { isInStock } from "@/lib/stock";

/**
 * /llms.txt: a plain-text guide to the shop for AI assistants (ChatGPT, Claude,
 * Perplexity...), following https://llmstxt.org. Rebuilt from the live catalog.
 */
export async function GET() {
  const { products, categories } = await getCatalogIndex();
  const tree = categoryTree(categories);
  const wa = whatsappLink();
  const line = (label: string, value: string | null | undefined) => (value ? `- ${label}: ${value}` : null);

  const text = [
    `# ${site.fullName}`,
    "",
    `> ${site.tagline} ${site.description} Based in Lebanon, owned by ${site.owner}. Orders are paid cash on delivery across Lebanon; some products need a deposit first. Prices are in ${site.currency}.`,
    "",
    "## Store",
    "",
    line("Website", site.url),
    line("Address", site.address),
    line("Map", site.map.url),
    line("Opening hours", site.hours.map((h) => `${h.days}: ${h.time}`).join("; ")),
    line("Phone", site.phone),
    line("WhatsApp", wa),
    line("Email", site.email),
    line("Instagram", site.social.instagram),
    line("TikTok", site.social.tiktok),
    "",
    "## How to buy",
    "",
    `- Browse or search the catalog at ${absoluteUrl("/shop")} (search: ${absoluteUrl("/shop?q=rtx")}).`,
    "- Add products to the cart and check out with a name, phone number and delivery address. Payment is cash on delivery. Products marked with a deposit need that part of the price paid before delivery, arranged by phone or WhatsApp.",
    "- Repairs (hardware and software), upgrades and custom PC builds are done in store.",
    "",
    "## Pages",
    "",
    `- [Home](${absoluteUrl("/")}): featured products, deals and services`,
    `- [Shop](${absoluteUrl("/shop")}): the full catalog, with price, brand, condition and on-sale filters`,
    `- [Contact & location](${absoluteUrl("/contact")}): address, hours and map`,
    "",
    "## Categories",
    "",
    ...tree.flatMap((c) => [
      `- [${c.name}](${absoluteUrl(categoryPath(c.slug))})${c.description ? `: ${c.description}` : ""}`,
      ...c.children.map((k) => `  - [${k.name}](${absoluteUrl(categoryPath(k.slug))})${k.description ? `: ${k.description}` : ""}`),
    ]),
    "",
    "## Products",
    "",
    products.length === 0 ? "- New stock is on its way." : null,
    ...products.map((p) => {
      const was = p.compare_at_price && Number(p.compare_at_price) > Number(p.price) ? ` (was ${formatPrice(p.compare_at_price)})` : "";
      const facts = [
        [p.brand, p.category?.name].filter(Boolean).join(", "),
        `${formatPrice(p.price)}${was}`,
        p.condition !== "new" ? conditionLabel(p.condition) : null,
        isInStock(p) ? "in stock" : "out of stock",
        p.deposit_percent ? `${p.deposit_percent}% deposit` : null,
      ]
        .filter(Boolean)
        .join(" · ");
      return `- [${p.name}](${absoluteUrl(`/products/${p.slug}`)}): ${facts}`;
    }),
    "",
  ]
    .filter((l) => l !== null)
    .join("\n");

  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
