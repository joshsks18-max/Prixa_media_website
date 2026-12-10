import { createHmac, timingSafeEqual } from "node:crypto";
import type { SendResult } from "./email";

export type WhatsAppConfig = {
  accessToken: string;
  phoneNumberId: string;
  apiVersion: string;
  templateName: string;
  templateLanguage: string;
};

/**
 * Sends an approved template message through the official WhatsApp Cloud API (Meta).
 * Template body variables: {{1}} first name, {{2}} enquiry reference.
 */
export async function sendWhatsAppTemplate(
  cfg: WhatsAppConfig,
  toE164: string,
  params: string[],
  fetchImpl: typeof fetch = fetch,
): Promise<SendResult> {
  try {
    const res = await fetchImpl(`https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: toE164.replace(/^\+/, ""),
        type: "template",
        template: {
          name: cfg.templateName,
          language: { code: cfg.templateLanguage },
          components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string; code?: number } };
    if (res.ok) return { ok: true, id: data.messages?.[0]?.id ?? null };
    return {
      ok: false,
      error: `WhatsApp ${res.status}: ${data.error?.message ?? "error"}`.slice(0, 500),
      retryable: res.status === 429 || res.status >= 500,
    };
  } catch (e) {
    return { ok: false, error: `WhatsApp request failed: ${(e as Error).message}`.slice(0, 500), retryable: true };
  }
}

/** Verifies Meta's X-Hub-Signature-256 header (HMAC-SHA256 of the raw body with the app secret). */
export function verifyMetaSignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const a = Buffer.from(header.slice(7));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
