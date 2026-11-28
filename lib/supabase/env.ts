export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

// Publishable key (sb_publishable_...). The legacy anon key is still accepted as a fallback.
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** False until the Supabase env vars are set in .env.local */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
