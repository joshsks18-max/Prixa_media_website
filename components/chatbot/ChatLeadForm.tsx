"use client";

import { useRef, useState } from "react";
import { services } from "@/config/services";
import { consentWording, enquiryFieldsSchema, fieldErrors } from "@/lib/validation/enquiry";
import { postEnquiry, readAttribution, rememberSubmission } from "@/lib/enquiry/client";
import { Turnstile } from "@/components/forms/Turnstile";
import { Icon } from "@/components/ui/Icon";
import { track } from "@/lib/analytics/events";

/** Milliseconds since the form appeared (spam heuristic; humans take a few seconds). */
const elapsedSince = (t: number) => Date.now() - t;

/**
 * Shown when the assistant recommends services. Contact details are typed into this form,
 * never into the chat itself, and a CRM lead is only created after the visitor gives explicit consent.
 * Used by both the AI chat and the guided (non-AI) chat; leads are tagged source "chatbot".
 */
export function ChatLeadForm({
  suggestion,
  startOpen = false,
  mode = "ai",
}: {
  suggestion: { services: string[]; summary: string };
  startOpen?: boolean;
  mode?: "ai" | "guide";
}) {
  const names = suggestion.services.map((slug) => services.find((s) => s.slug === slug)!).filter(Boolean);
  const serviceLabels = names.length ? names.map((s) => s.formLabel) : ["Not Sure Yet"];
  const [open, setOpen] = useState(startOpen);
  const [renderedAt] = useState(() => Date.now());
  const honeypot = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [token, setToken] = useState<string | undefined>();
  const [key] = useState(() => crypto.randomUUID());

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const fields = {
      fullName: String(fd.get("fullName") || ""),
      businessName: String(fd.get("businessName") || ""),
      phone: String(fd.get("phone") || ""),
      email: String(fd.get("email") || ""),
      services: serviceLabels,
      challenges: suggestion.summary,
      consentContact: fd.get("consentContact") === "on",
      consentMarketingEmail: false,
      consentWhatsapp: fd.get("consentWhatsapp") === "on",
    };
    const parsed = enquiryFieldsSchema.safeParse(fields);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    setFormError(null);
    const res = await postEnquiry({
      ...parsed.data,
      idempotencyKey: key,
      source: "chatbot",
      utm: readAttribution(),
      turnstileToken: token,
      website: honeypot.current?.value ?? "",
      elapsedMs: elapsedSince(renderedAt),
    });
    setBusy(false);
    if (res.ok) {
      rememberSubmission(res.reference);
      track("enquiry_submitted", { lead_ref: "chatbot", mode, services_count: serviceLabels.length });
      setDone(res.reference);
    } else {
      setFormError(res.message);
      if (res.fieldErrors) setErrors(res.fieldErrors);
    }
  }

  if (done) {
    return (
      <div className="rounded-[var(--radius-sm)] border border-success/40 p-4 text-sm" role="status">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <Icon name="check" size={16} className="text-success" /> Request received (reference {done})
        </p>
        <p className="mt-1 text-ink-2">Our team will contact you within one business hour during business hours.</p>
      </div>
    );
  }

  return (
    <div className="rounded-[var(--radius-sm)] border border-line p-4">
      {names.length > 0 && (
        <>
          <p className="text-sm text-ink-2">Suggested starting point:</p>
          <p className="mt-1 font-display font-bold text-ink">{names.map((s) => s.name).join(" + ")}</p>
        </>
      )}
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-on-primary"
        >
          Request a free callback
        </button>
      ) : (
        <form onSubmit={submit} noValidate className={`relative space-y-3 text-sm ${names.length ? "mt-3" : ""}`}>
          <p className="text-ink-2">
            We&apos;ll share this summary with our team: <span className="italic">“{suggestion.summary}”</span>
          </p>
          {(
            [
              ["fullName", "Full name", "text", "name"],
              ["businessName", "Business name (optional)", "text", "organization"],
              ["phone", "Phone number", "tel", "tel"],
              ["email", "Email address", "email", "email"],
            ] as const
          ).map(([name, label, type, ac]) => (
            <div key={name}>
              <label htmlFor={`chat-${name}`} className="block font-medium text-ink">
                {label}
              </label>
              <input
                id={`chat-${name}`}
                name={name}
                type={type}
                autoComplete={ac}
                aria-invalid={errors[name] ? true : undefined}
                aria-describedby={errors[name] ? `chat-${name}-err` : undefined}
                className="mt-1 h-11 w-full rounded-[var(--radius-xs)] border border-line bg-bg px-3 text-base text-ink focus:border-primary focus:outline-none aria-[invalid=true]:border-danger"
              />
              {errors[name] && (
                <p id={`chat-${name}-err`} className="mt-1 flex items-center gap-1 text-danger">
                  <Icon name="alert" size={13} /> {errors[name]}
                </p>
              )}
            </div>
          ))}
          <label className="flex items-start gap-2">
            <input type="checkbox" name="consentContact" className="mt-1 size-4 accent-[var(--primary)]" required />
            <span className="text-ink-2">{consentWording.contact}</span>
          </label>
          {errors.consentContact && (
            <p className="flex items-center gap-1 text-danger">
              <Icon name="alert" size={13} /> {errors.consentContact}
            </p>
          )}
          <label className="flex items-start gap-2">
            <input type="checkbox" name="consentWhatsapp" className="mt-1 size-4 accent-[var(--primary)]" />
            <span className="text-ink-2">{consentWording.whatsapp} (optional)</span>
          </label>
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="chat-website">Website</label>
            <input ref={honeypot} id="chat-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          <Turnstile onToken={setToken} />
          {formError && (
            <p role="alert" className="text-danger">
              {formError}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 items-center rounded-full bg-primary px-4 font-semibold text-on-primary disabled:opacity-60"
          >
            {busy ? "Sending…" : "Send my details"}
          </button>
        </form>
      )}
    </div>
  );
}
