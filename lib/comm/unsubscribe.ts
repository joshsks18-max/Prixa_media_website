import { createHmac, timingSafeEqual } from "node:crypto";

/** Signed, non-expiring unsubscribe tokens: `${leadId}.${hmac}`. No database lookup needed to verify. */
export function signUnsubscribe(leadId: string, secret: string): string {
  const mac = createHmac("sha256", secret).update(`unsub:${leadId}`).digest("base64url").slice(0, 32);
  return `${leadId}.${mac}`;
}

export function verifyUnsubscribe(token: string, secret: string): string | null {
  const [leadId, mac] = token.split(".");
  if (!leadId || !mac || !/^[0-9a-f-]{36}$/i.test(leadId)) return null;
  const expected = signUnsubscribe(leadId, secret).split(".")[1]!;
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return leadId;
}
