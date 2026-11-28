import type { Metadata, Viewport } from "next";
import { Manrope, Unbounded } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

const sans = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const display = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: `${site.fullName} | ${site.owner}`, template: `%s | ${site.name}` },
  description: site.description,
};

export const viewport: Viewport = { themeColor: "#0a0a0b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
