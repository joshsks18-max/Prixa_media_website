import type { AutomationSettings } from "./settings";

export type JobRow = {
  id: string;
  lead_id: string | null;
  channel: "email" | "whatsapp";
  kind: "enquiry_confirmation" | "followup_1" | "followup_2" | "owner_new_lead" | "owner_reminder";
  attempts: number;
  max_attempts: number;
  idempotency_key: string;
  payload: Record<string, unknown>;
};

export type LeadState = {
  status: string;
  archived_at: string | null;
  unsubscribed_at: string | null;
  automation_paused: boolean;
  marketing_email_consent: boolean;
  whatsapp_consent: boolean;
  last_contacted_at: string | null;
  responded_at: string | null;
};

type Ctx = {
  automation: AutomationSettings;
  providers: { email: boolean; whatsapp: boolean; ownerEmail: boolean; followups: boolean };
};

/**
 * Pure decision: should this queued job be sent right now? Re-checked at send time because
 * flags, settings, consent and lead status can all change after the job was queued.
 */
export function decideJob(job: JobRow, lead: LeadState | null, ctx: Ctx): { action: "send" } | { action: "skip"; reason: string } {
  if (!lead) return { action: "skip", reason: "Lead no longer exists" };
  if (job.channel === "email" && !ctx.providers.email) return { action: "skip", reason: "Email automation is off" };
  if (job.channel === "whatsapp" && !ctx.providers.whatsapp) return { action: "skip", reason: "WhatsApp automation is off" };

  switch (job.kind) {
    case "owner_new_lead":
      if (!ctx.automation.owner_notifications || !ctx.providers.ownerEmail) return { action: "skip", reason: "Owner notifications are off" };
      return { action: "send" };
    case "enquiry_confirmation":
      if (lead.archived_at) return { action: "skip", reason: "Lead archived" };
      if (job.channel === "email" && !ctx.automation.email_confirmation) return { action: "skip", reason: "Email confirmations are off" };
      if (job.channel === "whatsapp") {
        if (!ctx.automation.whatsapp_confirmation) return { action: "skip", reason: "WhatsApp confirmations are off" };
        if (!lead.whatsapp_consent) return { action: "skip", reason: "No WhatsApp consent" };
      }
      return { action: "send" };
    case "followup_1":
    case "followup_2":
      if (!ctx.automation.followups || !ctx.providers.followups) return { action: "skip", reason: "Follow-ups are off" };
      if (!lead.marketing_email_consent) return { action: "skip", reason: "No marketing email consent" };
      if (lead.unsubscribed_at) return { action: "skip", reason: "Unsubscribed" };
      if (lead.automation_paused) return { action: "skip", reason: "Automation paused for this lead" };
      if (lead.archived_at) return { action: "skip", reason: "Lead archived" };
      if (lead.status !== "new") return { action: "skip", reason: `Lead already ${lead.status.replace(/_/g, " ")}` };
      if (lead.last_contacted_at) return { action: "skip", reason: "Lead already contacted" };
      if (lead.responded_at) return { action: "skip", reason: "Lead already responded" };
      return { action: "send" };
    default:
      return { action: "skip", reason: "Unsupported job kind" };
  }
}
