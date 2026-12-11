import "server-only";
import { createHash } from "node:crypto";
import { brand } from "@/config/brand";

/**
 * Best-effort client IP from the host's own header. Never stored raw, only hashed.
 * Each host sets its header itself, so a visitor cannot fake it: Cloudflare sets cf-connecting-ip and Netlify sets
 * x-nf-client-connection-ip. Only the header of the host we run on is trusted (HOSTING_PLATFORM is set in
 * wrangler.jsonc), because a visitor could send the other host's header. The first X-Forwarded-For entry can be
 * written by the visitor, so it is only a fallback (local dev); trusting it first would let a bot dodge the
 * per-visitor limits on the enquiry form, login and AI chat by sending a new value each time.
 */
export function clientIp(headers: Headers): string {
  const platform =
    process.env.HOSTING_PLATFORM === "cloudflare"
      ? headers.get("cf-connecting-ip")
      : headers.get("x-nf-client-connection-ip");
  if (platform) return platform.trim();
  const xff = headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  return headers.get("x-real-ip") || "unknown";
}

/** Salted SHA-256 so IPs can be rate-limited and de-duplicated without storing them. */
export function hashIdentifier(value: string): string {
  const salt = process.env.IP_HASH_SALT || "prixa-dev-salt";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 48);
}

/**
 * CSRF defence for JSON endpoints: the browser must send an Origin (or Referer) from this site.
 * Cross-site form posts and other sites' scripts are rejected.
 */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin") || headers.get("referer");
  if (!origin) return false;
  let o: URL;
  try {
    o = new URL(origin);
  } catch {
    return false;
  }
  const host = headers.get("x-forwarded-host") || headers.get("host");
  const allowed = new Set<string>([new URL(brand.siteUrl).host]);
  if (host) allowed.add(host);
  return allowed.has(o.host);
}

export function truncate(v: string | null | undefined, max: number) {
  if (!v) return null;
  return v.length > max ? v.slice(0, max) : v;
}
