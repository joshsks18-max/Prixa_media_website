import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";

export type AdminContext = { supabase: SupabaseClient; user: User; email: string };

/**
 * Returns the signed-in admin or null. Verifies the session with Supabase Auth (getUser, not getSession)
 * and checks the admin_profiles allow-list. Cached per request.
 */
export const getAdmin = cache(async (): Promise<AdminContext | null> => {
  const supabase = await supabaseServer();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const { data: profile } = await supabase.from("admin_profiles").select("id, email").eq("id", data.user.id).maybeSingle();
  if (!profile) return null;
  return { supabase, user: data.user, email: profile.email as string };
});

/** For admin pages and server actions: redirects to the login page when not an admin. */
export async function requireAdmin(): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** For admin route handlers: returns a 401 Response instead of redirecting. */
export async function requireAdminApi(): Promise<AdminContext | Response> {
  const admin = await getAdmin();
  if (!admin) return Response.json({ error: "Not signed in as an admin." }, { status: 401 });
  return admin;
}
