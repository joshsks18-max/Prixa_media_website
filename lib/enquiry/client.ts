"use client";

/** Browser helpers for enquiry submission: attribution capture and the POST call. */

const ATTR_KEY = "prixa-attribution";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

export type Attribution = Partial<Record<(typeof UTM_KEYS)[number] | "referrer" | "landing_page", string>>;

/** Store first-touch attribution for this browser session (called once on page load). */
export function captureAttribution() {
  try {
    if (sessionStorage.getItem(ATTR_KEY)) return;
    const url = new URL(window.location.href);
    const data: Attribution = {};
    for (const k of UTM_KEYS) {
      const v = url.searchParams.get(k);
      if (v) data[k] = v.slice(0, 160);
    }
    if (document.referrer && !document.referrer.startsWith(window.location.origin)) {
      data.referrer = document.referrer.slice(0, 500);
    }
    data.landing_page = (url.pathname + url.search).slice(0, 500);
    sessionStorage.setItem(ATTR_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

export function readAttribution(): Attribution {
  try {
    return JSON.parse(sessionStorage.getItem(ATTR_KEY) || "{}");
  } catch {
    return {};
  }
}

export type SubmitResult =
  | { ok: true; reference: string }
  | { ok: false; status: number; message: string; fieldErrors?: Record<string, string> };

export async function postEnquiry(body: unknown): Promise<SubmitResult> {
  try {
    const res = await fetch("/api/enquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as {
      reference?: string;
      error?: string;
      fieldErrors?: Record<string, string>;
    };
    if (res.ok && data.reference) return { ok: true, reference: data.reference };
    return {
      ok: false,
      status: res.status,
      message: data.error || "We could not send your enquiry. Please try again.",
      fieldErrors: data.fieldErrors,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "You appear to be offline. Check your connection and try again.",
    };
  }
}

/** Remember a successful submission so the thank-you page can fire one conversion event. */
export function rememberSubmission(reference: string) {
  try {
    sessionStorage.setItem("prixa-last-enquiry", reference);
  } catch {
    /* ignore */
  }
}
