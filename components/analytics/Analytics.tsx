"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { setAnalyticsDispatcher, track } from "@/lib/analytics/events";
import { captureAttribution } from "@/lib/enquiry/client";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
    _fbq?: unknown;
  }
}

const CONSENT_KEY = "prixa-analytics-consent";
type Consent = "granted" | "denied" | null;

const listeners = new Set<() => void>();
function readConsent(): Consent {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}
export function setConsent(v: "granted" | "denied") {
  try {
    localStorage.setItem(CONSENT_KEY, v);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/**
 * Consent-aware GA4 + Meta Pixel loader.
 * Nothing is loaded and no event is sent until the visitor accepts analytics cookies.
 */
export function Analytics({ enabled, gaId, pixelId }: { enabled: boolean; gaId?: string; pixelId?: string }) {
  const consent = useSyncExternalStore(subscribe, readConsent, () => "denied" as Consent);
  const pathname = usePathname();
  const active = enabled && consent === "granted";

  useEffect(() => {
    captureAttribution();
  }, []);

  useEffect(() => {
    if (!active) {
      setAnalyticsDispatcher(null);
      return;
    }
    setAnalyticsDispatcher((event, params) => {
      if (gaId && window.gtag) window.gtag("event", event, params);
      if (pixelId && window.fbq) {
        if (event === "enquiry_submitted") window.fbq("track", "Lead", {});
        else if (event === "consultation_cta_click") window.fbq("trackCustom", "ConsultationClick", params);
        else if (event === "whatsapp_click" || event === "phone_click" || event === "email_click")
          window.fbq("track", "Contact", {});
      }
    });
    return () => setAnalyticsDispatcher(null);
  }, [active, gaId, pixelId]);

  useEffect(() => {
    if (!active) return;
    if (gaId && window.gtag) window.gtag("event", "page_view", { page_path: pathname });
    if (pixelId && window.fbq) window.fbq("track", "PageView");
    if (pathname?.startsWith("/services/")) track("service_page_view", { service: pathname.split("/")[2] });
  }, [active, pathname, gaId, pixelId]);

  if (!enabled) return null;

  return (
    <>
      {active && gaId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${gaId}',{send_page_view:false,anonymize_ip:true,allow_google_signals:false});`}
          </Script>
        </>
      )}
      {active && pixelId && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');`}
        </Script>
      )}
      <ConsentBanner consent={consent} />
    </>
  );
}

function ConsentBanner({ consent }: { consent: Consent }) {
  // Server snapshot is "denied", so the banner only appears after hydration, never in prerendered HTML.
  if (consent !== null) return null;
  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-3 bottom-3 z-[45] mx-auto max-w-2xl rounded-[var(--radius-md)] border border-line bg-surface p-5 shadow-[0_24px_60px_-28px_hsl(var(--shadow-color)/0.5)] max-lg:bottom-[84px]"
    >
      <p className="text-sm text-ink">
        We&apos;d like to use analytics cookies (Google Analytics and Meta Pixel) to understand how visitors use this
        site. They are off unless you accept. We never send your name, phone number or email to these services.{" "}
        <Link href="/privacy-policy" className="font-medium text-primary underline">
          Privacy policy
        </Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setConsent("granted")}
          className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-on-primary"
        >
          Accept analytics
        </button>
        <button
          type="button"
          onClick={() => setConsent("denied")}
          className="inline-flex h-10 items-center rounded-full border border-line-strong px-5 text-sm font-semibold text-ink"
        >
          Decline
        </button>
      </div>
    </div>
  );
}
