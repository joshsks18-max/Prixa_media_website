import type { EmailMessage } from "./templates";

export type SendResult = { ok: true; id: string | null } | { ok: false; error: string; retryable: boolean };

/** Sends one email through the Resend REST API. Only called by the worker when email automation is enabled. */
export async function sendEmail(
  opts: { apiKey: string; from: string; to: string; replyTo?: string; idempotencyKey: string; headers?: Record<string, string> },
  msg: EmailMessage,
  fetchImpl: typeof fetch = fetch,
): Promise<SendResult> {
  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${opts.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": opts.idempotencyKey.slice(0, 256),
      },
      body: JSON.stringify({
        from: opts.from,
        to: [opts.to],
        reply_to: opts.replyTo,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        headers: opts.headers,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (res.ok) return { ok: true, id: data.id ?? null };
    return { ok: false, error: `Resend ${res.status}: ${data.message ?? "error"}`.slice(0, 500), retryable: res.status === 429 || res.status >= 500 };
  } catch (e) {
    return { ok: false, error: `Resend request failed: ${(e as Error).message}`.slice(0, 500), retryable: true };
  }
}
