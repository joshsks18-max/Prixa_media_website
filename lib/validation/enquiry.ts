import { z } from "zod";
import { enquiryServiceOptions, isExclusiveEnquiryOption } from "@/config/services";
import { normalizePhone } from "./phone";

export const ENQUIRY_SOURCES = ["website_form", "chatbot"] as const;

const trimmed = (min: number, max: number, label: string) =>
  z
    .string({ error: `Enter your ${label}.` })
    .trim()
    .min(min, min <= 1 ? `Enter your ${label}.` : `${capitalise(label)} must be at least ${min} characters.`)
    .max(max, `${capitalise(label)} must be ${max} characters or fewer.`);

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Characters we never accept in names (control chars, angle brackets). */
const SAFE_TEXT = /^[^<>\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]*$/;

export const utmSchema = z
  .object({
    utm_source: z.string().max(120).optional(),
    utm_medium: z.string().max(120).optional(),
    utm_campaign: z.string().max(160).optional(),
    utm_term: z.string().max(160).optional(),
    utm_content: z.string().max(160).optional(),
    referrer: z.string().max(500).optional(),
    landing_page: z.string().max(500).optional(),
  })
  .partial()
  .default({});

/**
 * Tick or untick one "Services interested in" option. The individual services can be combined;
 * an exclusive option ("Complete Business Growth Solution", "Not Sure Yet") replaces everything else.
 */
export function toggleService(current: string[], opt: string, checked: boolean): string[] {
  if (!checked) return current.filter((s) => s !== opt);
  if (isExclusiveEnquiryOption(opt)) return [opt];
  return [...current.filter((s) => !isExclusiveEnquiryOption(s) && s !== opt), opt];
}

/** Fields the visitor fills in. Shared by the browser form and the API. */
export const enquiryFieldsSchema = z.object({
  fullName: trimmed(2, 100, "full name").regex(SAFE_TEXT, "Remove special characters such as < or >."),
  businessName: z
    .string()
    .trim()
    .max(120, "Business name must be 120 characters or fewer.")
    .regex(SAFE_TEXT, "Remove special characters such as < or >.")
    .optional()
    .default(""),
  phone: z
    .string({ error: "Enter your phone number." })
    .trim()
    .min(1, "Enter your phone number.")
    .refine((v) => normalizePhone(v) !== null, "Enter a valid phone number, for example 98437 57270 or +91 98437 57270."),
  email: z
    .string({ error: "Enter your email address." })
    .trim()
    .min(1, "Enter your email address.")
    .max(254, "Email address is too long.")
    .pipe(z.email("Enter a valid email address, for example name@business.com.")),
  services: z
    .array(z.enum(enquiryServiceOptions), { error: "Choose at least one option." })
    .min(1, "Choose at least one option, or pick “Not Sure Yet”.")
    .max(enquiryServiceOptions.length)
    .refine(
      (list) => !list.some(isExclusiveEnquiryOption) || list.length === 1,
      "“Complete Business Growth Solution” and “Not Sure Yet” can only be chosen on their own.",
    ),
  challenges: trimmed(10, 2000, "business challenges").refine(
    (v) => v.length >= 10,
    "Tell us a little more (at least 10 characters).",
  ),
  consentContact: z.literal(true, { error: "Please agree so we can contact you about your enquiry." }),
  consentMarketingEmail: z.boolean().default(false),
  consentWhatsapp: z.boolean().default(false),
});

/** Full request body accepted by POST /api/enquiry. */
export const enquiryRequestSchema = enquiryFieldsSchema.extend({
  idempotencyKey: z.uuid("Invalid submission key."),
  source: z.enum(ENQUIRY_SOURCES).default("website_form"),
  utm: utmSchema,
  /** Honeypot: must be empty. */
  website: z.string().max(0).optional().default(""),
  /** Milliseconds between form render and submit (spam heuristic). */
  elapsedMs: z.number().int().nonnegative().max(1000 * 60 * 60 * 24).optional(),
  turnstileToken: z.string().max(4096).optional(),
});

export type EnquiryFields = z.input<typeof enquiryFieldsSchema>;
export type EnquiryRequest = z.output<typeof enquiryRequestSchema>;

/** Map zod issues to { field: message } for field-level errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Consent wording stored with each consent record, so we can prove what the person agreed to. */
export const consentWording = {
  contact:
    "I agree that Prixa Media may store my details and contact me by phone, email or WhatsApp about this enquiry, as described in the privacy policy.",
  marketingEmail: "Send me occasional emails with growth tips and updates from Prixa Media. I can unsubscribe at any time.",
  whatsapp:
    "Send me WhatsApp messages about my enquiry and occasional updates from Prixa Media. I can opt out at any time by replying STOP.",
} as const;
