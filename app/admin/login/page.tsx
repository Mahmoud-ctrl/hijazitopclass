import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-ink-950 bg-stripes px-4 py-16">
      <div className="w-full max-w-sm">
        <Image src="/brand/logo-light.png" alt="Top Class" width={240} height={99} priority className="mx-auto h-20 w-auto" />
        <div className="mt-8 rounded-2xl bg-white p-6 shadow-2xl">
          <h1 className="font-display text-xl font-bold">Admin dashboard</h1>
          <p className="mt-1 text-sm text-zinc-500">Sign in to manage products and orders.</p>
          {!isSupabaseConfigured && (
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              Supabase isn&apos;t connected yet. Copy <code>.env.local.example</code> to <code>.env.local</code> and add your project keys.
            </p>
          )}
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
