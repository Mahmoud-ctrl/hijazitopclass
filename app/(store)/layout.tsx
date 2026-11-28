import { GoogleTagManager } from "@next/third-parties/google";
import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";
import { site } from "@/lib/site";

export default function StoreLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      {/* Store pages only, so the owner's admin visits don't count; and not in local development. */}
      {process.env.NODE_ENV === "production" && <GoogleTagManager gtmId={site.gtmId} />}
    </>
  );
}
