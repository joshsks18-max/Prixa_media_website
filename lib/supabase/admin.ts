import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/server-env";

let cached: SupabaseClient | null = null;

/**
 * Service-role client. Bypasses RLS — use ONLY on the server for:
 * public enquiry submission (after validation), the outbox worker/cron, and provider webhooks.
 * Never import this into a client component.
 */
export function supabaseAdmin(): SupabaseClient | null {
  const url = publicEnv.NEXT_PUBLIC_SUPABASE_URL;
  const key = serverEnv().SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  if (!cached) {
    cached = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { "x-application-name": "prixa-server" } },
    });
  }
  return cached;
}
