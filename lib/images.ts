import "server-only";
import fs from "node:fs";
import path from "node:path";

/**
 * Optional marketing photos live in /public/images. Drop a file in with one of
 * the names below and it appears on the site; until then a graphic is shown.
 *
 *   hero.webp          hero spotlight (gaming PC / setup)
 *   promo-build.webp   "Build your PC" tile
 *   promo-repair.webp  repairs tile + services section
 *   banner.webp        wide promo banner (desk / battlestation)
 *   cat-<slug>.webp    category cards, e.g. cat-laptops.webp
 *   products/<slug>.webp  photo for a product with none uploaded (else its category photo)
 */
const EXTS = [".webp", ".jpg", ".jpeg", ".png", ".avif"];

export function siteImage(name: string): string | null {
  for (const ext of EXTS) {
    const file = `${name}${ext}`;
    if (fs.existsSync(path.join(process.cwd(), "public", "images", file))) return `/images/${file}`;
  }
  return null;
}

/** A category's photo: the one uploaded in Admin, else cat-<slug> from /public/images. */
export function categoryImage(c: { slug: string; image_url?: string | null }): string | null {
  return c.image_url || siteImage(`cat-${c.slug}`);
}
