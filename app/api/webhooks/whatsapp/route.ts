import { supabaseAdmin } from "@/lib/supabase/admin";
import { flags, serverEnv } from "@/lib/server-env";
import { verifyMetaSignature } from "@/lib/comm/whatsapp";
import { safeEqual } from "@/lib/security/secret";
import { readBodyCapped } from "@/lib/security/body";

/** Meta webhook verification handshake. */
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const token = serverEnv().WHATSAPP_VERIFY_TOKEN;
  if (p.get("hub.mode") === "subscribe" && safeEqual(p.get("hub.verify_token"), token)) {
    return new Response(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

type StatusUpdate = { id: string; status: string; errors?: { title?: string }[] };
type InboundMessage = { from: string; type: string; text?: { body?: string } };

/** Delivery status updates and inbound replies. Signature-verified with the app secret. */
export async function POST(request: Request) {
  const raw = await readBodyCapped(request, 512 * 1024);
  if (raw === null) return new Response("Payload too large", { status: 413 });
  const env = serverEnv();
  if (!env.WHATSAPP_APP_SECRET || !verifyMetaSignature(raw, request.headers.get("x-hub-signature-256"), env.WHATSAPP_APP_SECRET)) {
    return new Response("Invalid signature", { status: 401 });
  }
  const db = flags().supabase ? supabaseAdmin() : null;
  if (!db) return new Response("OK", { status: 200 });

  let body: { entry?: { changes?: { value?: { statuses?: StatusUpdate[]; messages?: InboundMessage[] } }[] }[] };
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const s of change.value?.statuses ?? []) {
        const { data: job } = await db.from("communication_jobs").select("id, lead_id").eq("provider_message_id", s.id).maybeSingle();
        await db.from("communication_logs").insert({
          lead_id: job?.lead_id ?? null,
          job_id: job?.id ?? null,
          channel: "whatsapp",
          direction: "outbound",
          status: s.status.slice(0, 40),
          provider_message_id: s.id,
          summary: s.errors?.[0]?.title ? `WhatsApp ${s.status}: ${s.errors[0].title}`.slice(0, 2000) : `WhatsApp ${s.status}`,
        });
      }
      for (const m of change.value?.messages ?? []) {
        const phone = `+${m.from.replace(/\D/g, "")}`;
        const { data: lead } = await db.from("leads").select("id").eq("phone_e164", phone).order("created_at", { ascending: false }).limit(1).maybeSingle();
        if (!lead) continue;
        const text = (m.text?.body ?? "").trim();
        const optOut = /^(stop|unsubscribe)$/i.test(text);
        await db
          .from("leads")
          .update(optOut ? { whatsapp_consent: false, responded_at: new Date().toISOString() } : { responded_at: new Date().toISOString() })
          .eq("id", lead.id);
        if (optOut) {
          await db.from("consent_records").insert({ lead_id: lead.id, consent_type: "whatsapp", granted: false, wording: "Replied STOP on WhatsApp", source: "whatsapp" });
        }
        await db.from("communication_logs").insert({
          lead_id: lead.id,
          channel: "whatsapp",
          direction: "inbound",
          status: optOut ? "opted_out" : "received",
          summary: optOut ? "Replied STOP: WhatsApp messages turned off" : `WhatsApp reply (${m.type})`,
        });
      }
    }
  }
  return new Response("OK", { status: 200 });
}
