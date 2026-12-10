import { addBusinessDays } from "@/lib/business-hours";
import type { AutomationSettings } from "./settings";

export type JobPlan = {
  channel: "email" | "whatsapp";
  kind: "enquiry_confirmation" | "followup_1" | "followup_2" | "owner_new_lead" | "owner_reminder";
  scheduled_for: string;
  payload?: Record<string, unknown>;
};

export type PlanInput = {
  now: Date;
  /** Effective provider flags: enabled in env AND credentials present. */
  providers: { email: boolean; whatsapp: boolean; scheduledFollowups: boolean; ownerEmail: boolean };
  /** Owner's switches in the CRM settings page. */
  automation: AutomationSettings;
  consent: { marketingEmail: boolean; whatsapp: boolean };
};

/**
 * Decides which messages to queue for a new enquiry. A job is queued only when the provider is configured,
 * the owner has switched that automation on, and the person gave the consent it needs.
 *
 * - Enquiry confirmation email: transactional reply to their own request (covered by contact consent).
 * - WhatsApp confirmation: only with explicit WhatsApp consent.
 * - Follow-ups 1 and 2 (email): only with marketing email consent, after 2 and 5 business days.
 *   The worker cancels them if the lead has been contacted, replied, unsubscribed or was archived.
 * - Owner notification: an email to the owner about the new lead.
 */
export function planEnquiryJobs({ now, providers, automation, consent }: PlanInput): JobPlan[] {
  const jobs: JobPlan[] = [];
  const at = now.toISOString();
  if (providers.email && automation.email_confirmation) {
    jobs.push({ channel: "email", kind: "enquiry_confirmation", scheduled_for: at });
  }
  if (providers.whatsapp && automation.whatsapp_confirmation && consent.whatsapp) {
    jobs.push({ channel: "whatsapp", kind: "enquiry_confirmation", scheduled_for: at });
  }
  if (providers.email && providers.ownerEmail && automation.owner_notifications) {
    jobs.push({ channel: "email", kind: "owner_new_lead", scheduled_for: at });
  }
  if (providers.email && providers.scheduledFollowups && automation.followups && consent.marketingEmail) {
    jobs.push({ channel: "email", kind: "followup_1", scheduled_for: addBusinessDays(now, 2).toISOString() });
    jobs.push({ channel: "email", kind: "followup_2", scheduled_for: addBusinessDays(now, 5).toISOString() });
  }
  return jobs;
}
