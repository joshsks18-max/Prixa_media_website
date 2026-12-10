import { supabaseAdmin } from "@/lib/supabase/admin";
import { flags, serverEnv } from "@/lib/server-env";
import { verifyUnsubscribe } from "@/lib/comm/unsubscribe";
import { brand } from "@/config/brand";

async function unsubscribe(token: string | null): Promise<boolean> {
  const secret = serverEnv().UNSUBSCRIBE_SECRET;
  const db = flags().supabase ? supabaseAdmin() : null;
  if (!token || !secret || !db) return false;
  const leadId = verifyUnsubscribe(token, secret);
  if (!leadId) return false;
  const now = new Date().toISOString();
  await db.from("leads").update({ unsubscribed_at: now, marketing_email_consent: false }).eq("id", leadId).is("unsubscribed_at", null);
  await db.from("consent_records").insert({ lead_id: leadId, consent_type: "marketing_email", granted: false, wording: "Unsubscribed via email link", source: "email" });
  await db.from("communication_jobs").update({ status: "cancelled", last_error: "Unsubscribed" }).eq("lead_id", leadId).eq("status", "pending").in("kind", ["followup_1", "followup_2"]);
  await db.from("communication_logs").insert({ lead_id: leadId, channel: "email", direction: "inbound", status: "unsubscribed", summary: "Unsubscribed from follow-up emails" });
  return true;
}

function page(ok: boolean) {
  const body = ok
    ? "You have been unsubscribed. You will not receive any more follow-up emails from us."
    : `This unsubscribe link is not valid. Email ${brand.email.address} and we will remove you straight away.`;
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribe | ${brand.name}</title></head><body style="font-family:system-ui,sans-serif;max-width:520px;margin:15vh auto;padding:0 20px;color:#111C38"><h1 style="font-size:24px">${ok ? "Unsubscribed" : "Link not valid"}</h1><p style="line-height:1.6;color:#526079">${body}</p><p><a href="${brand.siteUrl}" style="color:#2453E6">Back to ${brand.name}</a></p></body></html>`,
    { status: ok ? 200 : 400, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );
}

/** Link click: show a confirmation page. */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  return page(await unsubscribe(token));
}

/** RFC 8058 one-click unsubscribe from mail clients. */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const ok = await unsubscribe(token);
  return new Response(null, { status: ok ? 200 : 400 });
}
