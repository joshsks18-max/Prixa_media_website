import "server-only";
import { brand } from "@/config/brand";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { flags, serverEnv } from "@/lib/server-env";
import { sendEmail } from "./email";
import { ownerReminderEmail } from "./templates";
import { parseAutomation } from "./settings";

/** Emails the owner a digest of reminders that are due and not yet notified. Each reminder is notified once. */
export async function sendOwnerReminders(now = new Date()): Promise<{ notified: number }> {
  const f = flags();
  const env = serverEnv();
  const db = f.supabase ? supabaseAdmin() : null;
  if (!db || !f.email || !env.OWNER_NOTIFICATION_EMAIL) return { notified: 0 };
  const { data: s } = await db.from("site_settings").select("value").eq("key", "automation").maybeSingle();
  if (!parseAutomation(s?.value).owner_reminders) return { notified: 0 };

  const { data: due } = await db
    .from("follow_up_reminders")
    .select("id, due_at, lead_id, leads(reference, full_name)")
    .is("completed_at", null)
    .is("notified_at", null)
    .lte("due_at", now.toISOString())
    .order("due_at")
    .limit(50);
  if (!due || due.length === 0) return { notified: 0 };

  const items = due.map((r) => {
    const lead = (Array.isArray(r.leads) ? r.leads[0] : r.leads) as { reference: string; full_name: string } | null;
    return {
      reference: lead?.reference ?? "",
      full_name: lead?.full_name ?? "",
      due: new Date(r.due_at as string).toLocaleString("en-IN", { timeZone: brand.hours.timezone, dateStyle: "medium", timeStyle: "short" }),
      url: `${brand.siteUrl}/admin/leads/${r.lead_id}`,
    };
  });
  const ids = due.map((r) => r.id as string);
  const res = await sendEmail(
    { apiKey: env.RESEND_API_KEY!, from: env.EMAIL_FROM!, to: env.OWNER_NOTIFICATION_EMAIL, idempotencyKey: `reminders:${ids.sort().join(",")}`.slice(0, 256) },
    ownerReminderEmail(items),
  );
  if (!res.ok) return { notified: 0 };
  await db.from("follow_up_reminders").update({ notified_at: now.toISOString() }).in("id", ids);
  return { notified: ids.length };
}
