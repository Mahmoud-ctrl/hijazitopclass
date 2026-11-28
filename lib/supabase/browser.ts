"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

export function browserClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}
