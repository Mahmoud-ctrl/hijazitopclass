import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "./env";

let client: SupabaseClient | null = null;

/**
 * Anonymous client that never touches cookies, so it is safe inside
 * `'use cache'` functions (catalog reads) and for calling place_order().
 * Returns null when Supabase isn't configured yet.
 */
export function publicClient() {
  if (!isSupabaseConfigured) return null;
  client ??= createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
