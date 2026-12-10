import { brand } from "@/config/brand";
import { consentWording, enquiryRequestSchema, fieldErrors } from "@/lib/validation/enquiry";
import { normalizePhone } from "@/lib/validation/phone";
import { planEnquiryJobs, type JobPlan } from "@/lib/comm/plan";
import { parseAutomation } from "@/lib/comm/settings";

export const MAX_BODY_BYTES = 16 * 1024;
const MIN_ELAPSED_MS = 2500;

export const unavailableMessage = `Online enquiries are not available right now. Please WhatsApp or call ${brand.phone.display}, or email ${brand.email.address}.`;

type RpcResult = { data: unknown; error: { message: string } | null };
export type EnquiryDb = {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<RpcResult>;
  from: (table: string) => {
    select: (cols: string) => { eq: (c: string, v: string) => { maybeSingle: () => PromiseLike<{ data: { value?: unknown } | null }> } };
  };
};

export type EnquiryDeps = {
  db: EnquiryDb | null;
  now: () => Date;
  ipHash: string;
  userAgent: string | null;
  sameOrigin: boolean;
  /** Returns false when the caller is over the limit. */
  rateLimit: () => Promise<boolean>;
  verifyTurnstile: (token: string | undefined) => Promise<boolean>;
  turnstileRequired: boolean;
  providers: { email: boolean; whatsapp: boolean; scheduledFollowups: boolean; ownerEmail: boolean };
  /** Called after the lead is safely stored (e.g. to process queued messages). Failures never affect the response. */
  onCreated?: (leadId: string, jobs: JobPlan[]) => void;
};

export type EnquiryResult = { status: number; body: Record<string, unknown> };

/**
 * Validates and stores a public enquiry. Success is reported only after the database confirms the insert.
 * Communication failures can never lose a lead: messages are queued in the same transaction and sent later.
 */
export async function handleEnquiry(raw: string, deps: EnquiryDeps): Promise<EnquiryResult> {
  if (!deps.sameOrigin) return { status: 403, body: { error: "This request was blocked. Please submit the form from our website." } };
  if (raw.length > MAX_BODY_BYTES) return { status: 413, body: { error: "Your message is too long. Please shorten it and try again." } };
  if (!deps.db) return { status: 503, body: { error: unavailableMessage, fallback: true } };

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { status: 400, body: { error: "We could not read your submission. Please try again." } };
  }

  const parsed = enquiryRequestSchema.safeParse(json);
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    if (errors.website) return { status: 400, body: { error: "Submission rejected." } };
    return { status: 422, body: { error: "Please check the highlighted fields.", fieldErrors: errors } };
  }
  const input = parsed.data;

  if (input.elapsedMs !== undefined && input.elapsedMs < MIN_ELAPSED_MS) {
    return { status: 429, body: { error: "That was quick! Please wait a moment and submit again." } };
  }
  if (!(await deps.rateLimit())) {
    return { status: 429, body: { error: `Too many submissions from your connection. Please try again later, or WhatsApp us on ${brand.phone.display}.` } };
  }
  if (deps.turnstileRequired && !(await deps.verifyTurnstile(input.turnstileToken))) {
    return { status: 400, body: { error: "We could not verify you are human. Please complete the check and try again.", fieldErrors: { turnstile: "Please complete the check." } } };
  }

  const phone = normalizePhone(input.phone)!;
  const now = deps.now();

  let automationValue: unknown = undefined;
  try {
    const { data } = await deps.db.from("site_settings").select("value").eq("key", "automation").maybeSingle();
    automationValue = data?.value;
  } catch {
    // Settings unavailable: every automation stays off.
  }
  const jobs = planEnquiryJobs({
    now,
    providers: deps.providers,
    automation: parseAutomation(automationValue),
    consent: { marketingEmail: input.consentMarketingEmail, whatsapp: input.consentWhatsapp },
  });

  const payload = {
    idempotency_key: input.idempotencyKey,
    full_name: input.fullName,
    business_name: input.businessName,
    phone_e164: phone,
    phone_raw: input.phone.slice(0, 40),
    email: input.email,
    services: input.services,
    challenges: input.challenges,
    source: input.source,
    ...pickUtm(input.utm),
    ip_hash: deps.ipHash,
    user_agent: deps.userAgent?.slice(0, 300) ?? null,
    marketing_email_consent: input.consentMarketingEmail,
    whatsapp_consent: input.consentWhatsapp,
    consents: [
      { type: "contact", granted: true, wording: consentWording.contact },
      { type: "marketing_email", granted: input.consentMarketingEmail, wording: consentWording.marketingEmail },
      { type: "whatsapp", granted: input.consentWhatsapp, wording: consentWording.whatsapp },
    ],
    jobs,
  };

  const { data, error } = await deps.db.rpc("submit_enquiry", { p: payload });
  const row = Array.isArray(data) ? (data[0] as { lead_id: string; reference: string; created: boolean } | undefined) : undefined;
  if (error || !row) {
    return { status: 500, body: { error: `We could not save your enquiry. Please try again, or WhatsApp us on ${brand.phone.display}.`, fallback: true } };
  }
  if (row.created && jobs.length > 0 && deps.onCreated) {
    try {
      deps.onCreated(row.lead_id, jobs);
    } catch {
      // never affects the saved lead
    }
  }
  return { status: row.created ? 201 : 200, body: { ok: true, reference: row.reference } };
}

function pickUtm(utm: Record<string, string | undefined>) {
  const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "referrer", "landing_page"] as const;
  const out: Record<string, string | null> = {};
  for (const k of keys) out[k] = utm[k] ? String(utm[k]).slice(0, k === "referrer" || k === "landing_page" ? 500 : 160) : null;
  return out;
}
