"use client";

import type { ComponentProps } from "react";
import { track, type AnalyticsEvent } from "@/lib/analytics/events";

/** Anchor that fires a privacy-safe analytics event on click (no-op without consent). */
export function TrackedLink({
  event,
  location,
  external,
  ...rest
}: ComponentProps<"a"> & { event: AnalyticsEvent; location: string; external?: boolean }) {
  return (
    <a
      {...rest}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={(e) => {
        track(event, { location });
        rest.onClick?.(e);
      }}
    />
  );
}
