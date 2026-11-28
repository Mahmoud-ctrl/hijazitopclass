import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

// Source for app/opengraph-image.jpg, the preview shown when the site is shared
// (WhatsApp, Facebook, Instagram DMs, X...). The live site uses the JPEG, because
// WhatsApp drops large preview images and this renders as a ~500 KB PNG.
//
// To change the design: copy this file to app/opengraph-image.tsx, delete
// app/opengraph-image.jpg, edit, open /opengraph-image in the browser, save it
// as a JPEG (aim for under 300 KB) back to app/opengraph-image.jpg, then remove
// app/opengraph-image.tsx again.
export const alt = `${site.fullName}: ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GOLD = "#f9c23c";
const INK = "#0a0a0b";
const HEADLINE = ["Computers, parts", "& repairs."];
const CHIPS = ["Laptops", "Gaming PCs", "PC parts", "Repairs"];

const TAGLINE = "Cash on delivery across Lebanon";

/** A Google font (the site's own), subset to `text`. Returns null if offline so the build never fails. */
async function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(text)}`)
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

const dataUrl = (buf: Buffer, type: string) => `data:${type};base64,${buf.toString("base64")}`;

export default async function Image() {
  const dir = join(process.cwd(), "assets", "og");
  const [background, logo, display, body] = await Promise.all([
    readFile(join(dir, "background.jpg")),
    readFile(join(dir, "logo.png")),
    googleFont("Unbounded", 700, HEADLINE.join("")),
    googleFont("Manrope", 600, TAGLINE + CHIPS.join("")),
  ]);
  const fonts = [
    ...(display ? [{ name: "Unbounded", data: display, weight: 700 as const, style: "normal" as const }] : []),
    ...(body ? [{ name: "Manrope", data: body, weight: 600 as const, style: "normal" as const }] : []),
  ];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: INK, color: "white" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img only */}
        <img src={dataUrl(background, "image/jpeg")} alt="" width={1200} height={630} style={{ position: "absolute", top: 0, left: 0 }} />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 1200,
            height: 630,
            display: "flex",
            backgroundImage: "linear-gradient(90deg, rgba(10,10,11,1) 0%, rgba(10,10,11,0.9) 45%, rgba(10,10,11,0.3) 100%)",
          }}
        />

        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", width: "100%" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={dataUrl(logo, "image/png")} alt="" width={267} height={110} />

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontFamily: display ? "Unbounded" : undefined,
                fontSize: 76,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: -2,
              }}
            >
              <span>{HEADLINE[0]}</span>
              <span style={{ color: GOLD }}>{HEADLINE[1]}</span>
            </div>
            <div style={{ display: "flex", marginTop: 24, fontSize: 30, color: "#d4d4d8", fontFamily: body ? "Manrope" : undefined }}>{TAGLINE}</div>
          </div>

          <div style={{ display: "flex", gap: 14, fontFamily: body ? "Manrope" : undefined }}>
            {CHIPS.map((c) => (
              <div
                key={c}
                style={{
                  display: "flex",
                  padding: "12px 24px",
                  borderRadius: 999,
                  fontSize: 24,
                  fontWeight: 600,
                  background: "rgba(255,255,255,0.1)",
                  border: "1px solid rgba(255,255,255,0.18)",
                }}
              >
                {c}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
