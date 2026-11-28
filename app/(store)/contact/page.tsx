import type { Metadata } from "next";
import { VisitUs } from "@/components/store/visit-us";

export const metadata: Metadata = { title: "Contact & location", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Contact us</h1>
      <p className="mt-2 max-w-xl text-zinc-600">
        Questions about a product, a custom build or a repair? Visit the shop or reach us on social media.
      </p>
      <div className="mt-8">
        <VisitUs />
      </div>
    </div>
  );
}
