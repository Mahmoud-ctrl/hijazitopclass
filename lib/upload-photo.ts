"use client";
import { getUploadUrl } from "@/app/admin/actions";
import { friendlyUploadError } from "@/lib/errors";

/**
 * Uploads one (already compressed) photo to R2 and returns its public URL.
 * The server checks the admin and signs a 5-minute link; the file goes straight
 * from the browser to R2, never through the app server.
 */
export async function uploadPhoto(
  file: File,
  folder: "products" | "categories",
  shownName = file.name,
): Promise<{ url: string } | { error: string }> {
  const ticket = await getUploadUrl(folder, file.type).catch((e: Error) => ({ error: friendlyUploadError({ message: `network ${e.message}` }, shownName) }));
  if ("error" in ticket) return ticket;
  try {
    const res = await fetch(ticket.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
    if (!res.ok) return { error: friendlyUploadError({ message: `${res.status} ${await res.text()}` }, shownName) };
  } catch (e) {
    return { error: friendlyUploadError({ message: `network ${(e as Error).message}` }, shownName) };
  }
  return { url: ticket.publicUrl };
}
