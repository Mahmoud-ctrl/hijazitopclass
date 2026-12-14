import { categoryPath } from "@/lib/categories";
import type { Product } from "./types";
import { absoluteUrl, site } from "./site";
import { isInStock } from "./stock";

/**
 * schema.org data (JSON-LD) so Google and AI assistants understand the shop and
 * its products: rich results with price, stock and store hours.
 */

const storeId = `${site.url}/#store`;

/** The shop itself, as a local computer store. */
export function storeJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ComputerStore",
        "@id": storeId,
        name: site.fullName,
        alternateName: site.name,
        description: site.description,
        url: site.url,
        logo: absoluteUrl("/brand/icon-512.png"),
        image: absoluteUrl("/opengraph-image.jpg"),
        ...(site.phone ? { telephone: site.phone } : {}),
        ...(site.email ? { email: site.email } : {}),
        address: { "@type": "PostalAddress", streetAddress: site.address, addressCountry: site.country },
        geo: { "@type": "GeoCoordinates", latitude: site.map.lat, longitude: site.map.lng },
        hasMap: site.map.url,
        openingHoursSpecification: site.openingHours.map((h) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: h.days.map((d) => `https://schema.org/${d}`),
          opens: h.opens,
          closes: h.closes,
        })),
        currenciesAccepted: site.currency,
        paymentAccepted: "Cash",
        areaServed: { "@type": "Country", name: "Lebanon" },
        sameAs: Object.values(site.social),
      },
      {
        "@type": "WebSite",
        "@id": `${site.url}/#website`,
        name: site.fullName,
        url: site.url,
        publisher: { "@id": storeId },
        // Lets Google show a search box for the shop in results.
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${site.url}/shop?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

/** The ones search engines know. A custom condition is left out rather than guessed. */
const CONDITION: Record<string, string> = {
  new: "https://schema.org/NewCondition",
  used: "https://schema.org/UsedCondition",
  refurbished: "https://schema.org/RefurbishedCondition",
};

/** One product page: the product with its offer, plus the breadcrumb trail. */
export function productJsonLd(p: Product) {
  const url = absoluteUrl(`/products/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${url}#product`,
        name: p.name,
        url,
        sku: p.slug,
        ...(p.description ? { description: p.description } : {}),
        ...(p.images.length ? { image: p.images.map(absoluteUrl) } : {}),
        ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
        ...(p.category ? { category: p.category.name } : {}),
        ...(p.specs.some((s) => s.label && s.value)
          ? { additionalProperty: p.specs.filter((s) => s.label && s.value).map((s) => ({ "@type": "PropertyValue", name: s.label, value: s.value })) }
          : {}),
        offers: {
          "@type": "Offer",
          url,
          price: Number(p.price).toFixed(2),
          priceCurrency: site.currency,
          availability: isInStock(p) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          ...(Object.hasOwn(CONDITION, p.condition) ? { itemCondition: CONDITION[p.condition] } : {}),
          seller: { "@id": storeId },
          acceptedPaymentMethod: "https://schema.org/Cash",
          areaServed: { "@type": "Country", name: "Lebanon" },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: "Shop", item: absoluteUrl("/shop") },
          ...(p.category ? [{ name: p.category.name, item: absoluteUrl(categoryPath(p.category.slug)) }] : []),
          { name: p.name, item: url },
        ].map((crumb, i) => ({ "@type": "ListItem", position: i + 1, ...crumb })),
      },
    ],
  };
}
