"use client";

/** Longest side of an uploaded photo, in pixels. Sharp on a 2x screen at the product page's largest size. */
const MAX_SIDE = 1600;
const QUALITY = 0.85;

// Animated or vector images would lose what makes them special if redrawn.
const KEEP_AS_IS = new Set(["image/gif", "image/svg+xml"]);

/**
 * Shrinks a photo to at most 1600px on its long side and re-saves it as WebP, in the browser,
 * before it's uploaded. A 4 MB phone photo usually comes out around 150–300 KB.
 * Falls back to the original file when the browser can't read it or can't write WebP
 * (older Safari), or when the result wouldn't be smaller. Transparency is kept.
 */
export async function compressImage(file: File): Promise<File> {
  if (KEEP_AS_IS.has(file.type)) return file;
  try {
    // "from-image" turns phone photos the right way up using their EXIF orientation.
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", QUALITY));
    // Browsers that can't write WebP hand back a PNG instead: keep the original then.
    if (!blob || blob.type !== "image/webp") return file;
    if (blob.size >= file.size) return file;

    const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
    return new File([blob], name, { type: "image/webp", lastModified: Date.now() });
  } catch {
    return file;
  }
}
