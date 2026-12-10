/**
 * Privacy-safe analytics events.
 *
 * - Events are only forwarded when analytics is enabled AND the visitor has given consent
 *   (see components/analytics/Analytics.tsx, which installs the dispatcher).
 * - Parameters are restricted to an allow-list of non-personal keys. Names, phone numbers,
 *   emails and free text (e.g. business challenges) can never be sent.
 */

export type AnalyticsEvent =
  | "page_view"
  | "service_page_view"
  | "consultation_cta_click"
  | "enquiry_form_start"
  | "enquiry_submitted"
  | "whatsapp_click"
  | "phone_click"
  | "email_click"
  | "chatbot_open"
  | "chatbot_message"
  | "blog_article_view";

const ALLOWED_KEYS = new Set([
  "location",
  "service",
  "services_count",
  "page_path",
  "article_slug",
  "category",
  "mode",
  "lead_ref",
]);

export type EventParams = Record<string, string | number | boolean | undefined>;

/** Remove anything not on the allow-list and anything that looks like an email or phone number. */
export function sanitizeParams(params: EventParams = {}): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (!ALLOWED_KEYS.has(k) || v === undefined) continue;
    if (typeof v === "string") {
      if (/@/.test(v) || /\+?\d[\d\s-]{7,}\d/.test(v)) continue;
      out[k] = v.slice(0, 100);
    } else {
      out[k] = v;
    }
  }
  return out;
}

type Dispatcher = (event: AnalyticsEvent, params: Record<string, string | number | boolean>) => void;

let dispatcher: Dispatcher | null = null;

export function setAnalyticsDispatcher(d: Dispatcher | null) {
  dispatcher = d;
}

export function track(event: AnalyticsEvent, params?: EventParams) {
  if (typeof window === "undefined" || !dispatcher) return;
  try {
    dispatcher(event, sanitizeParams(params));
  } catch {
    /* analytics must never break the page */
  }
}

/** Fire an event at most once per browser session for a given key (prevents duplicate conversions). */
export function trackOnce(key: string, event: AnalyticsEvent, params?: EventParams) {
  if (typeof window === "undefined" || !dispatcher) return;
  const storageKey = `prixa-evt:${key}`;
  try {
    if (sessionStorage.getItem(storageKey)) return;
    sessionStorage.setItem(storageKey, "1");
  } catch {
    /* ignore */
  }
  track(event, params);
}
