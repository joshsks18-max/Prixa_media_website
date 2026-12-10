"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { flags } from "@/lib/server-env";
import { clientIp, hashIdentifier } from "@/lib/security/request";
import { dbRateLimit, memoryRateLimit } from "@/lib/security/rate-limit";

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
  if (!memoryRateLimit(`login:${ipHash}`, 8, 15 * 60_000) || !memoryRateLimit(`login-email:${emailHash}`, 8, 15 * 60_000)) return { error: generic };
  const svc = flags().supabase ? supabaseAdmin() : null;
  if (svc && !(await dbRateLimit(svc, "login", emailHash, 900, 10))) return { error: generic };

  const { data, error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error || !data.user) return { error: "That email and password do not match." };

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
