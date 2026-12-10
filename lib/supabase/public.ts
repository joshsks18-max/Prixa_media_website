import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

let cached: SupabaseClient | null = null;

/** Anonymous, cookie-free client for public reads (published blog posts). Safe to use inside "use cache". */
export function supabasePublic(): SupabaseClient | null {
  const url = publicEnv.NEXT_PUBLIC_SUPABASE_URL;
  const anon = publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  if (!cached) {
    cached = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return cached;
}
