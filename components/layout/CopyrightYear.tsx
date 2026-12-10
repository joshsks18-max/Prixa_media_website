"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * Dynamic copyright year. The server renders the build year; the client renders the current year,
 * so a site prerendered in December still shows the right year in January.
 */
export function CopyrightYear() {
  const year = useSyncExternalStore(
    noop,
    () => new Date().getFullYear(),
    () => BUILD_YEAR,
  );
  return <span suppressHydrationWarning>{year}</span>;
}

const BUILD_YEAR = Number(process.env.NEXT_PUBLIC_BUILD_YEAR) || 2026;
