import Image from "next/image";
import { CategoryIcon } from "./icons";

/** Product photo, or a branded placeholder when the product has none yet. */
export function ProductImage({
  src,
  alt,
  categorySlug,
  sizes,
  priority,
}: {
  src: string | null | undefined;
  alt: string;
  categorySlug?: string | null;
  sizes: string;
  priority?: boolean;
}) {
  if (src) {
    // Bundled stock photos (/images/...) are full-bleed; uploaded shots are cut-outs on white.
    const photo = src.startsWith("/images/");
    const img = (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        // Blending is costly on phones, so there the cut-out sits on a white tile instead.
        className={photo ? "object-cover" : "object-contain p-5 lg:mix-blend-multiply"}
      />
    );
    return photo ? img : <div className="absolute inset-0 bg-white lg:bg-transparent">{img}</div>;
  }
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#ffffff,#ececea_70%)]">
      <div className="absolute inset-[18%] rounded-full bg-brand-400/15 blur-2xl" aria-hidden />
      <CategoryIcon slug={categorySlug} className="relative h-[38%] w-[38%] text-zinc-800" strokeWidth={1} />
      <span className="absolute bottom-3 right-3 font-display text-[10px] font-semibold uppercase tracking-widest text-zinc-400">Top Class</span>
    </div>
  );
}
