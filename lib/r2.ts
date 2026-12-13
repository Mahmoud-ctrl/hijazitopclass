import "server-only";
import { AwsClient } from "aws4fetch";

/**
 * Product and category photos live in Cloudflare R2 (no bandwidth charges).
 * The browser uploads straight to R2 with a short-lived signed link from
 * getUploadUrl in app/admin/actions.ts, so the keys never leave the server.
 */
const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } = process.env;

export const isR2Configured = Boolean(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET && R2_PUBLIC_URL);

/** Photo types the admin may upload, and the file extension each is stored under. */
export const PHOTO_TYPES: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/avif": "avif",
  "image/gif": "gif",
};

const client = isR2Configured
  ? new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID!, secretAccessKey: R2_SECRET_ACCESS_KEY!, service: "s3", region: "auto" })
  : null;

/** A link that lets the browser PUT one file at `key` for the next 5 minutes, with exactly this Content-Type. */
export async function signedUploadUrl(key: string, contentType: string): Promise<string> {
  if (!client) throw new Error("R2 is not configured");
  const url = new URL(`https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}/${key}`);
  url.searchParams.set("X-Amz-Expires", "300");
  const signed = await client.sign(new Request(url, { method: "PUT", headers: { "Content-Type": contentType } }), {
    // allHeaders: sign Content-Type too (aws4fetch skips it by default), so the
    // link can't be reused to store, say, an HTML page instead of a photo.
    aws: { signQuery: true, allHeaders: true },
  });
  return signed.url;
}

/** Where the stored file is served from. */
export function publicPhotoUrl(key: string): string {
  return `${R2_PUBLIC_URL!.replace(/\/$/, "")}/${key}`;
}

/** Whether a link points at our own photo storage: R2, or Supabase Storage for older uploads. */
export function isStoredPhotoUrl(url: string): boolean {
  if (isR2Configured && url.startsWith(publicPhotoUrl(""))) return true;
  return /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\//.test(url);
}
