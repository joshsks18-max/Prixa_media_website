"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { flags } from "@/lib/server-env";
import { clientIp, hashIdentifier } from "@/lib/security/request";
import { dbRateLimit } from "@/lib/security/rate-limit";

const failures = new Map<string, number[]>();
function tooManyFailures(key: string, max = 8, windowMs = 15 * 60_000) {
  const now = Date.now();
  const list = (failures.get(key) ?? []).filter((t) => now - t < windowMs);
  failures.set(key, list);
  return list.length >= max;
}
function recordFailure(key: string) {
  failures.set(key, [...(failures.get(key) ?? []), Date.now()]);
}

export type SignInState = { error?: string } | undefined;

const schema = z.object({ email: z.email().max(254), password: z.string().min(1).max(200) });

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = schema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Enter your email address and password." };

  const supabase = await supabaseServer();
  if (!supabase) return { error: "Sign-in is not available: Supabase is not configured yet. See docs/DEPLOYMENT.md." };

  const ipHash = hashIdentifier(clientIp(await headers()));
  const emailHash = hashIdentifier(parsed.data.email.toLowerCase());
  const generic = "Too many attempts. Wait 15 minutes and try again.";
  // Only failed attempts count towards the limits.
  if (tooManyFailures(`login:${ipHash}`) || tooManyFailures(`login-email:${emailHash}`)) return { error: generic };
  const svc = flags().supabase ? supabaseAdmin() : null;
  if (svc) {
    const since = new Date(Date.now() - 15 * 60_000).toISOString();
    const { count } = await svc.from("rate_limit_events").select("id", { count: "exact", head: true }).eq("bucket", "login_fail").eq("key_hash", emailHash).gt("created_at", since);
    if ((count ?? 0) >= 10) return { error: generic };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error || !data.user) {
    recordFailure(`login:${ipHash}`);
    recordFailure(`login-email:${emailHash}`);
    if (svc) await dbRateLimit(svc, "login_fail", emailHash, 900, 1000);
    return { error: "That email and password do not match." };
  }

  const { data: profile } = await supabase.from("admin_profiles").select("id").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    return { error: "This account does not have access to the dashboard." };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase?.auth.signOut();
  redirect("/admin/login");
}
