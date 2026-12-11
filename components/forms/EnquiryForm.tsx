"use client";

import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { enquiryServiceOptions, isExclusiveEnquiryOption, services } from "@/config/services";
import { brand, whatsappHref } from "@/config/brand";
import { consentWording, enquiryFieldsSchema, fieldErrors, toggleService } from "@/lib/validation/enquiry";
import { postEnquiry, readAttribution, rememberSubmission } from "@/lib/enquiry/client";
import { track, trackOnce } from "@/lib/analytics/events";
import { Button } from "@/components/ui/Button";
import { Icon, WhatsAppGlyph } from "@/components/ui/Icon";
import { Turnstile } from "./Turnstile";
import { enquiryPage, thankYou } from "@/config/content";

type Values = {
  fullName: string;
  businessName: string;
  phone: string;
  email: string;
  services: string[];
  challenges: string;
  consentContact: boolean;
  consentMarketingEmail: boolean;
  consentWhatsapp: boolean;
};

const fieldOrder: (keyof Values)[] = ["fullName", "businessName", "phone", "email", "services", "challenges", "consentContact"];

const labels: Record<string, string> = {
  fullName: "Full name",
  businessName: "Business name",
  phone: "Phone number",
  email: "Email address",
  services: "Services interested in",
  challenges: "Business challenges",
  consentContact: "Contact consent",
};

function initialServices(param: string | null): string[] {
  if (!param) return [];
  const match = services.find((s) => s.slug === param);
  return match ? [match.formLabel] : [];
}

function blankValues(services: string[] = []): Values {
  return {
    fullName: "",
    businessName: "",
    phone: "",
    email: "",
    services,
    challenges: "",
    consentContact: false,
    consentMarketingEmail: false,
    consentWhatsapp: false,
  };
}

export function EnquiryForm() {
  const params = useSearchParams();
  const [values, setValues] = useState<Values>(() => blankValues(initialServices(params.get("service"))));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [submitError, setSubmitError] = useState<{ message: string; status: number } | null>(null);
  const [sentRef, setSentRef] = useState<string | null>(null);
  const [token, setToken] = useState<string | undefined>();
  // A fresh key and start time per enquiry, so a second enquiry is not mistaken for a retry of the first.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [renderedAt, setRenderedAt] = useState(() => Date.now());
  // Bumped after each successful submit to remount the Turnstile widget (its tokens are single use).
  const [round, setRound] = useState(0);
  const started = useRef(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const exclusiveChosen = values.services.some(isExclusiveEnquiryOption);

  function validate(v: Values) {
    const r = enquiryFieldsSchema.safeParse(v);
    return r.success ? {} : fieldErrors(r.error);
  }

  function update<K extends keyof Values>(key: K, value: Values[K]) {
    if (!started.current) {
      started.current = true;
      track("enquiry_form_start", { location: "enquiry_page" });
    }
    const next = { ...values, [key]: value };
    setValues(next);
    if (touched[key] || status === "error") {
      const e = validate(next);
      setErrors((prev) => {
        const copy = { ...prev };
        if (e[key]) copy[key] = e[key];
        else delete copy[key];
        return copy;
      });
    }
  }

  function blur(key: keyof Values) {
    setTouched((t) => ({ ...t, [key]: true }));
    const e = validate(values);
    setErrors((prev) => {
      const copy = { ...prev };
      if (e[key]) copy[key] = e[key];
      else delete copy[key];
      return copy;
    });
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (status === "submitting") return;
    const e = validate(values);
    setErrors(e);
    setTouched(Object.fromEntries(fieldOrder.map((k) => [k, true])));
    if (Object.keys(e).length) {
      setStatus("error");
      setSubmitError(null);
      window.requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setStatus("submitting");
    setSubmitError(null);
    setSentRef(null);
    const res = await postEnquiry({
      ...values,
      idempotencyKey,
      source: "website_form",
      utm: readAttribution(),
      website: honeypot.current?.value ?? "",
      elapsedMs: Date.now() - renderedAt,
      turnstileToken: token,
    });
    if (res.ok) {
      rememberSubmission(res.reference);
      trackOnce(`lead:${res.reference}`, "enquiry_submitted", { lead_ref: "website" });
      // Clear the form in place so the same visitor can send another enquiry straight away.
      setValues(blankValues());
      setErrors({});
      setTouched({});
      setStatus("idle");
      setToken(undefined);
      setIdempotencyKey(crypto.randomUUID());
      setRenderedAt(Date.now());
      setRound((r) => r + 1);
      if (honeypot.current) honeypot.current.value = "";
      started.current = false;
      setSentRef(res.reference);
      window.requestAnimationFrame(() => {
        summaryRef.current?.focus();
        summaryRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
      return;
    }
    setStatus("error");
    if (res.fieldErrors && Object.keys(res.fieldErrors).length) {
      setErrors(res.fieldErrors);
      window.requestAnimationFrame(() => summaryRef.current?.focus());
    } else {
      setSubmitError({ message: res.message, status: res.status });
      window.requestAnimationFrame(() => summaryRef.current?.focus());
    }
  }

  const errorList = fieldOrder.filter((k) => errors[k]);
  const describe = (k: string, hint?: string) =>
    [hint ? `${k}-hint` : null, errors[k] ? `${k}-error` : null].filter(Boolean).join(" ") || undefined;

  const inputCls =
    "mt-2 block w-full rounded-[var(--radius-sm)] border border-line-strong bg-surface px-4 text-ink placeholder:text-ink-2/60 transition-colors focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 aria-[invalid=true]:border-danger";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-7" aria-describedby="form-required-note">
      <p id="form-required-note" className="text-sm text-ink-2">
        Fields marked <span aria-hidden="true">*</span>
        <span className="sr-only">required</span> are required.
      </p>

      <div ref={summaryRef} tabIndex={-1} className="outline-none" aria-live="assertive">
        {sentRef && (
          <div role="status" className="rounded-[var(--radius-sm)] border border-primary/50 bg-accent-bg p-4">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <Icon name="check" size={18} className="text-primary" /> {enquiryPage.sentHeadline}
            </p>
            <p className="mt-1.5 text-sm text-ink">{thankYou.body}</p>
            <p className="mt-2 text-sm text-ink">
              Your reference: <strong className="font-semibold">{sentRef}</strong>. We&apos;ll respond {brand.responseCommitment} during
              business hours ({brand.hours.label}).
            </p>
            <p className="mt-2 text-sm text-ink-2">{enquiryPage.sentAgain}</p>
          </div>
        )}
        {status === "error" && errorList.length > 0 && (
          <div className="rounded-[var(--radius-sm)] border border-danger/50 bg-danger/5 p-4">
            <p className="flex items-center gap-2 font-semibold text-danger">
              <Icon name="alert" size={18} /> Please fix {errorList.length === 1 ? "1 field" : `${errorList.length} fields`}:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6 text-sm text-ink">
              {errorList.map((k) => (
                <li key={k}>
                  <a href={`#${k === "services" ? "services-0" : k}`} className="underline underline-offset-2">
                    {labels[k]}: {errors[k]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {submitError && (
          <div className="rounded-[var(--radius-sm)] border border-danger/50 bg-danger/5 p-4">
            <p className="flex items-center gap-2 font-semibold text-danger">
              <Icon name="alert" size={18} /> Your enquiry was not sent
            </p>
            <p className="mt-1.5 text-sm text-ink">{submitError.message}</p>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-primary underline">
                <WhatsAppGlyph size={16} /> Message us on WhatsApp
              </a>
              <a href={brand.phone.href} className="inline-flex items-center gap-1.5 font-semibold text-primary underline">
                <Icon name="phone" size={16} /> Call {brand.phone.display}
              </a>
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Field id="fullName" label="Full name" required error={errors.fullName}>
          <input
            id="fullName"
            name="fullName"
            autoComplete="name"
            required
            maxLength={100}
            value={values.fullName}
            onChange={(e) => update("fullName", e.target.value)}
            onBlur={() => blur("fullName")}
            aria-invalid={errors.fullName ? true : undefined}
            aria-describedby={describe("fullName")}
            className={`${inputCls} h-12`}
          />
        </Field>
        <Field id="businessName" label="Business name" error={errors.businessName} hint="Optional for personal brands">
          <input
            id="businessName"
            name="businessName"
            autoComplete="organization"
            maxLength={120}
            value={values.businessName}
            onChange={(e) => update("businessName", e.target.value)}
            onBlur={() => blur("businessName")}
            aria-invalid={errors.businessName ? true : undefined}
            aria-describedby={describe("businessName", "hint")}
            className={`${inputCls} h-12`}
          />
        </Field>
        <Field id="phone" label="Phone number" required error={errors.phone} hint="Indian numbers can be entered without +91">
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            maxLength={20}
            value={values.phone}
            onChange={(e) => update("phone", e.target.value)}
            onBlur={() => blur("phone")}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={describe("phone", "hint")}
            className={`${inputCls} h-12`}
          />
        </Field>
        <Field id="email" label="Email address" required error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            maxLength={254}
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            onBlur={() => blur("email")}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describe("email")}
            className={`${inputCls} h-12`}
          />
        </Field>
      </div>

      <fieldset aria-describedby={describe("services", "hint")} aria-invalid={errors.services ? true : undefined}>
        <legend className="font-semibold text-ink">
          Services interested in <span aria-hidden="true" className="text-danger">*</span>
        </legend>
        <p id="services-hint" className="mt-1 text-sm text-ink-2">
          {enquiryPage.servicesHint}
        </p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {enquiryServiceOptions.map((opt, i) => {
            const checked = values.services.includes(opt);
            const locked = exclusiveChosen && !isExclusiveEnquiryOption(opt);
            return (
              <label
                key={opt}
                className={`flex min-h-12 items-center gap-3 rounded-[var(--radius-sm)] border px-4 py-3 transition-colors ${
                  checked
                    ? "cursor-pointer border-primary bg-accent-bg"
                    : locked
                      ? "cursor-not-allowed border-line opacity-55"
                      : "cursor-pointer border-line-strong hover:border-primary"
                }`}
              >
                <input
                  id={`services-${i}`}
                  type="checkbox"
                  name="services"
                  value={opt}
                  checked={checked}
                  disabled={locked}
                  onChange={(e) => update("services", toggleService(values.services, opt, e.target.checked))}
                  onBlur={() => blur("services")}
                  className="size-[18px] shrink-0 accent-[var(--primary)]"
                />
                <span className="text-[0.9375rem] font-medium text-ink">{opt}</span>
              </label>
            );
          })}
        </div>
        {errors.services && <ErrorText id="services-error">{errors.services}</ErrorText>}
      </fieldset>

      <Field id="challenges" label="Business challenges" required error={errors.challenges} hint="What would you like to improve? A few sentences is plenty.">
        <textarea
          id="challenges"
          name="challenges"
          required
          rows={5}
          maxLength={2000}
          value={values.challenges}
          onChange={(e) => update("challenges", e.target.value)}
          onBlur={() => blur("challenges")}
          aria-invalid={errors.challenges ? true : undefined}
          aria-describedby={describe("challenges", "hint")}
          className={`${inputCls} min-h-36 py-3`}
        />
        <p className="mt-1 text-right text-xs text-ink-2" aria-hidden="true">
          {values.challenges.length}/2000
        </p>
      </Field>

      {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
      <div aria-hidden="true" className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input ref={honeypot} id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <fieldset className="space-y-4 rounded-[var(--radius-md)] border border-line p-5">
        <legend className="px-1 text-sm font-semibold text-ink">Privacy and contact preferences</legend>
        <label className="flex items-start gap-3">
          <input
            id="consentContact"
            type="checkbox"
            checked={values.consentContact}
            onChange={(e) => update("consentContact", e.target.checked)}
            aria-invalid={errors.consentContact ? true : undefined}
            aria-describedby={errors.consentContact ? "consentContact-error" : undefined}
            className="mt-1 size-[18px] shrink-0 accent-[var(--primary)]"
          />
          <span className="text-[0.9375rem] text-ink">
            {consentWording.contact} <span aria-hidden="true" className="text-danger">*</span>{" "}
            <a href="/privacy-policy" target="_blank" className="text-primary underline">
              Read the privacy policy
            </a>
          </span>
        </label>
        {errors.consentContact && <ErrorText id="consentContact-error">{errors.consentContact}</ErrorText>}
        <p className="text-sm text-ink-2">Optional follow-ups (you can change your mind at any time):</p>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={values.consentMarketingEmail}
            onChange={(e) => update("consentMarketingEmail", e.target.checked)}
            className="mt-1 size-[18px] shrink-0 accent-[var(--primary)]"
          />
          <span className="text-[0.9375rem] text-ink">{consentWording.marketingEmail}</span>
        </label>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={values.consentWhatsapp}
            onChange={(e) => update("consentWhatsapp", e.target.checked)}
            className="mt-1 size-[18px] shrink-0 accent-[var(--primary)]"
          />
          <span className="text-[0.9375rem] text-ink">{consentWording.whatsapp}</span>
        </label>
      </fieldset>

      <Turnstile key={round} onToken={setToken} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" size="lg" loading={status === "submitting"} icon="arrow-right" className="w-full sm:w-auto">
          {status === "submitting" ? "Sending your enquiry…" : enquiryPage.submit}
        </Button>
        <p className="text-sm text-ink-2">We reply {brand.responseCommitment} during business hours.</p>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  required,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="font-semibold text-ink">
        {label}
        {required && (
          <span aria-hidden="true" className="text-danger">
            {" "}
            *
          </span>
        )}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-sm text-ink-2">
          {hint}
        </p>
      )}
      {children}
      {error && <ErrorText id={`${id}-error`}>{error}</ErrorText>}
    </div>
  );
}

function ErrorText({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-sm font-medium text-danger">
      <Icon name="alert" size={15} className="mt-0.5 shrink-0" />
      <span>
        <span className="sr-only">Error: </span>
        {children}
      </span>
    </p>
  );
}
