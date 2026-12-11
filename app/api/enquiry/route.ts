import { after } from "next/server";
import { handleEnquiry, type EnquiryDb } from "@/lib/enquiry/handle";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { flags, serverEnv } from "@/lib/server-env";
import { clientIp, hashIdentifier, isSameOrigin } from "@/lib/security/request";
import { dbRateLimit, memoryRateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstile } from "@/lib/security/turnstile";
import { processDueJobs } from "@/lib/comm/worker";
import { readBodyCapped } from "@/lib/security/body";
import { MAX_BODY_BYTES } from "@/lib/enquiry/handle";

export async function POST(request: Request) {
  const raw = await readBodyCapped(request, MAX_BODY_BYTES);
  if (raw === null) {
    return Response.json({ error: "Your message is too long. Please shorten it and try again." }, { status: 413, headers: { "Cache-Control": "no-store" } });
  }
  const ip = clientIp(request.headers);
  const ipHash = hashIdentifier(ip);
  const f = flags();
  const env = serverEnv();
  const db = f.supabase ? supabaseAdmin() : null;

  const result = await handleEnquiry(raw, {
    db: db as unknown as EnquiryDb | null,
    now: () => new Date(),
    ipHash,
    userAgent: request.headers.get("user-agent"),
    sameOrigin: isSameOrigin(request.headers),
    rateLimit: async () => {
      if (!memoryRateLimit(`enquiry:${ipHash}`, 5, 10 * 60_000)) return false;
      return db ? dbRateLimit(db, "enquiry", ipHash, 3600, 10) : true;
    },
    verifyTurnstile: (token) => verifyTurnstile(token, ip, env.TURNSTILE_SECRET_KEY),
    turnstileRequired: f.turnstile,
    providers: {
      email: f.email,
      whatsapp: f.whatsapp,
      scheduledFollowups: f.scheduledFollowups,
      ownerEmail: Boolean(env.OWNER_NOTIFICATION_EMAIL),
    },
    onCreated: (leadId) => {
      // Fast path: send immediate messages now. The scheduled worker retries anything that fails.
      after(() => processDueJobs({ leadId, limit: 5 }).catch(() => undefined));
    },
  });

  return Response.json(result.body, {
    status: result.status,
    headers: { "Cache-Control": "no-store" },
  });
}
