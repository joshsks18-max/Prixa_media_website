import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { brand } from "@/config/brand";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { flags, serverEnv } from "@/lib/server-env";
import { sendEmail, type SendResult } from "./email";
import { sendWhatsAppTemplate } from "./whatsapp";
import { enquiryConfirmationEmail, followUpEmail, ownerNewLeadEmail, type LeadForMessage } from "./templates";
import { signUnsubscribe } from "./unsubscribe";
import { parseAutomation, type AutomationSettings } from "./settings";
import { decideJob, type JobRow, type LeadState } from "./decide";

type ProviderDeps = {
  email: (to: string, msg: ReturnType<typeof enquiryConfirmationEmail>, key: string, headers?: Record<string, string>) => Promise<SendResult>;
  whatsapp: (to: string, params: string[]) => Promise<SendResult>;
};

export type WorkerSummary = { claimed: number; sent: number; skipped: number; failed: number; retried: number };

/**
 * Processes due communication jobs. Safe to run in parallel: jobs are claimed atomically (FOR UPDATE SKIP LOCKED).
 * Every outcome is written to communication_logs. Nothing is sent when the matching flag is off.
 */
export async function processDueJobs(opts: { leadId?: string; limit?: number } = {}): Promise<WorkerSummary> {
  const summary: WorkerSummary = { claimed: 0, sent: 0, skipped: 0, failed: 0, retried: 0 };
  const f = flags();
  const db = f.supabase ? supabaseAdmin() : null;
  if (!db) return summary;
  const env = serverEnv();

  const providers: ProviderDeps = {
    email: (to, msg, key, headers) =>
      sendEmail({ apiKey: env.RESEND_API_KEY!, from: env.EMAIL_FROM!, to, replyTo: brand.email.address, idempotencyKey: key, headers }, msg),
    whatsapp: (to, params) =>
      sendWhatsAppTemplate(
        {
          accessToken: env.WHATSAPP_ACCESS_TOKEN!,
          phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID!,
          apiVersion: env.WHATSAPP_API_VERSION,
          templateName: env.WHATSAPP_TEMPLATE_NAME!,
          templateLanguage: env.WHATSAPP_TEMPLATE_LANGUAGE,
        },
        to,
        params,
      ),
  };

  const { data: settingsRow } = await db.from("site_settings").select("value").eq("key", "automation").maybeSingle();
  const automation = parseAutomation(settingsRow?.value);

  const { data: jobs, error } = await db.rpc("claim_due_jobs", { p_limit: opts.limit ?? 20, p_lead: opts.leadId ?? null });
  if (error || !Array.isArray(jobs)) return summary;
  summary.claimed = jobs.length;

  for (const job of jobs as JobRow[]) {
    const outcome = await runJob(db, job, automation, f, env, providers);
    summary[outcome]++;
  }
  return summary;
}

async function runJob(
  db: SupabaseClient,
  job: JobRow,
  automation: AutomationSettings,
  f: ReturnType<typeof flags>,
  env: ReturnType<typeof serverEnv>,
  providers: ProviderDeps,
): Promise<keyof Omit<WorkerSummary, "claimed">> {
  const { data: lead } = job.lead_id
    ? await db
        .from("leads")
        .select(
          "id, reference, full_name, business_name, email, phone_e164, services, challenges, source, created_at, status, archived_at, unsubscribed_at, automation_paused, marketing_email_consent, whatsapp_consent, last_contacted_at, responded_at",
        )
        .eq("id", job.lead_id)
        .maybeSingle()
    : { data: null };

  const decision = decideJob(job, (lead as LeadState | null) ?? null, {
    automation,
    providers: { email: f.email, whatsapp: f.whatsapp, ownerEmail: Boolean(env.OWNER_NOTIFICATION_EMAIL), followups: f.scheduledFollowups },
  });

  if (decision.action === "skip") {
    await finish(db, job, "skipped", decision.reason);
    return "skipped";
  }

  const l = lead as LeadForMessage;
  let result: SendResult;
  const key = job.idempotency_key;
  switch (job.kind) {
    case "enquiry_confirmation":
      result =
        job.channel === "email"
          ? await providers.email(l.email, enquiryConfirmationEmail(l), key)
          : await providers.whatsapp(l.phone_e164, [l.full_name.split(/\s+/)[0] || "there", l.reference]);
      break;
    case "followup_1":
    case "followup_2": {
      const unsub = `${brand.siteUrl}/api/unsubscribe?token=${encodeURIComponent(signUnsubscribe(l.id, env.UNSUBSCRIBE_SECRET!))}`;
      result = await providers.email(l.email, followUpEmail(l, job.kind === "followup_1" ? 1 : 2, unsub), key, {
        "List-Unsubscribe": `<${unsub}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      });
      break;
    }
    case "owner_new_lead":
      result = await providers.email(env.OWNER_NOTIFICATION_EMAIL!, ownerNewLeadEmail(l, `${brand.siteUrl}/admin/leads/${l.id}`), key);
      break;
    default:
      await finish(db, job, "skipped", "Unsupported job kind");
      return "skipped";
  }

  if (result.ok) {
    await db
      .from("communication_jobs")
      .update({ status: "sent", sent_at: new Date().toISOString(), provider_message_id: result.id, locked_at: null, last_error: null })
      .eq("id", job.id);
    await log(db, job, "sent", `${label(job)} sent`, result.id);
    return "sent";
  }

  const exhausted = job.attempts >= job.max_attempts || !result.retryable;
  if (exhausted) {
    await db.from("communication_jobs").update({ status: "failed", locked_at: null, last_error: result.error }).eq("id", job.id);
    await log(db, job, "failed", `${label(job)} failed: ${result.error}`);
    return "failed";
  }
  // Exponential backoff: 2, 4, 8, 16 minutes …
  const delayMin = Math.min(2 ** job.attempts, 240);
  await db
    .from("communication_jobs")
    .update({ status: "pending", locked_at: null, last_error: result.error, scheduled_for: new Date(Date.now() + delayMin * 60_000).toISOString() })
    .eq("id", job.id);
  await log(db, job, "retrying", `${label(job)} will retry in ${delayMin} min: ${result.error}`);
  return "retried";
}

function label(job: JobRow) {
  const names: Record<string, string> = {
    enquiry_confirmation: "Confirmation",
    followup_1: "Follow-up 1",
    followup_2: "Follow-up 2",
    owner_new_lead: "Owner notification",
    owner_reminder: "Owner reminder",
  };
  return `${names[job.kind] ?? job.kind} (${job.channel})`;
}

async function finish(db: SupabaseClient, job: JobRow, status: "skipped" | "cancelled", reason: string) {
  await db.from("communication_jobs").update({ status, locked_at: null, last_error: reason }).eq("id", job.id);
  await log(db, job, status, `${label(job)} ${status}: ${reason}`);
}

async function log(db: SupabaseClient, job: JobRow, status: string, summary: string, providerId?: string | null) {
  await db.from("communication_logs").insert({
    lead_id: job.lead_id,
    job_id: job.id,
    channel: job.channel,
    direction: "outbound",
    status,
    provider_message_id: providerId ?? null,
    summary: summary.slice(0, 2000),
  });
}
