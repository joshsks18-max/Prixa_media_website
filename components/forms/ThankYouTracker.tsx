"use client";

import { useEffect } from "react";
import { trackOnce } from "@/lib/analytics/events";

/**
 * Fires the lead conversion event once, and only if this browser just completed a successful submission
 * (the reference is stored in sessionStorage by the form after the server confirmed the lead was saved).
 */
export function ThankYouTracker() {
  useEffect(() => {
    let ref: string | null = null;
    try {
      ref = sessionStorage.getItem("prixa-last-enquiry");
    } catch {
      /* ignore */
    }
    if (!ref) return;
    // Wait a moment so the consent-aware dispatcher is installed first.
    const t = window.setTimeout(() => trackOnce(`lead:${ref}`, "enquiry_submitted", { lead_ref: "website" }), 400);
    return () => window.clearTimeout(t);
  }, []);
  return null;
}
