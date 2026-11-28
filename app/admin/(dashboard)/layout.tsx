import { Loader2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSidebar } from "@/components/admin/sidebar";
import { requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Top Class Admin" }, robots: { index: false } };

// The admin area is always rendered per request for the signed-in user.
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-zinc-100 md:flex-row">
      <AdminSidebar />
      <div className="min-w-0 flex-1">
        <Suspense
          fallback={
            <div className="flex h-64 items-center justify-center text-zinc-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          }
        >
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </div>
    </div>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <div className="mx-auto max-w-6xl p-4 sm:p-8">{children}</div>;
}
