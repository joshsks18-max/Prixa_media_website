import "server-only";

/** Verifies a Cloudflare Turnstile token server-side. Returns true when Turnstile is not configured. */
export async function verifyTurnstile(token: string | undefined, ip: string, secret: string | undefined): Promise<boolean> {
  if (!secret) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: ip });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
