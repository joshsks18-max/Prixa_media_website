/**
 * Environment configuration and feature flags.
 *
 * - Every optional integration is OFF unless its flag is "true" AND its credentials are present.
 * - Feature flags (ENABLE_*) are server variables. The root layout reads them on the server and passes
 *   booleans to client components, so no flag needs a NEXT_PUBLIC_ duplicate.
 * - Server-only secrets are read only on the server (see `serverEnv`). Never prefix them with NEXT_PUBLIC_.
 */
import { z } from "zod";

const bool = z
  .string()
  .optional()
  .transform((v) => v === "true" || v === "1");

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? v.trim() : undefined));

const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: optionalString,
  NEXT_PUBLIC_SUPABASE_URL: optionalString.pipe(z.string().url().optional()),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalString,
  NEXT_PUBLIC_GA_MEASUREMENT_ID: optionalString.pipe(z.string().regex(/^G-[A-Z0-9]+$/).optional()),
  NEXT_PUBLIC_META_PIXEL_ID: optionalString.pipe(z.string().regex(/^\d{6,20}$/).optional()),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalString,
});

/** NEXT_PUBLIC_ values must be referenced literally so Next can inline them in client bundles. */
export const publicEnv = publicSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
  NEXT_PUBLIC_META_PIXEL_ID: process.env.NEXT_PUBLIC_META_PIXEL_ID,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
});

export const publicFlags = {
  supabase: Boolean(publicEnv.NEXT_PUBLIC_SUPABASE_URL && publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  turnstile: Boolean(publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
};
