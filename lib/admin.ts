import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { BUILT_IN_CONDITIONS, sortConditions } from "./conditions";
import { isSupabaseConfigured } from "./supabase/env";
import { serverClient } from "./supabase/server";

/** The signed-in user and whether they are listed in public.admins. */
export const getAdminSession = cache(async () => {
  if (!isSupabaseConfigured) return null;
  // Admin pages are always rendered per request (the auth check reads the clock).
  await connection();
  const supabase = await serverClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: row } = await supabase.from("admins").select("user_id").eq("user_id", claims.sub).maybeSingle();
  return {
    supabase,
    user: { id: claims.sub, email: (claims.email as string | undefined) ?? "" },
    isAdmin: Boolean(row),
  };
});

/** Use at the top of every admin page and Server Action. */
export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!session.isAdmin) redirect("/admin/login?error=not-admin");
  return session;
}

/** The conditions to offer in the product form: the built-in ones and any custom one a product uses. */
export async function getConditions(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"]) {
  const { data } = await supabase
    .from("products")
    .select("condition")
    .not("condition", "in", `(${BUILT_IN_CONDITIONS.join(",")})`);
  return sortConditions([...BUILT_IN_CONDITIONS, ...(data ?? []).map((r: { condition: string }) => r.condition)]);
}
