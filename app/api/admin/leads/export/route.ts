import { requireAdminApi } from "@/lib/auth/require-admin";
import { applyLeadFilters, parseLeadFilters } from "@/lib/crm/filters";
import { toCsv } from "@/lib/crm/csv";
import { sourceLabel, statusMeta, type LeadStatus } from "@/lib/crm/status";
import { audit } from "@/lib/admin/audit";

export async function GET(request: Request) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const f = parseLeadFilters(Object.fromEntries(new URL(request.url).searchParams));
  const { data, error } = await applyLeadFilters(
    admin.supabase
      .from("leads")
      .select("reference, full_name, business_name, phone_e164, email, services, challenges, status, source, utm_source, utm_medium, utm_campaign, marketing_email_consent, whatsapp_consent, follow_up_at, created_at"),
    f,
  ).limit(5000);
  if (error) return Response.json({ error: "Export failed." }, { status: 500 });

  const headers = ["Reference", "Name", "Business", "Phone", "Email", "Services", "Challenges", "Status", "Source", "UTM source", "UTM medium", "UTM campaign", "Email updates consent", "WhatsApp consent", "Follow-up (UTC)", "Received (UTC)"];
  const rows = (data ?? []).map((l) => [
    l.reference, l.full_name, l.business_name, l.phone_e164, l.email, l.services, l.challenges,
    statusMeta[l.status as LeadStatus]?.label ?? l.status, sourceLabel[l.source] ?? l.source,
    l.utm_source, l.utm_medium, l.utm_campaign, l.marketing_email_consent ? "Yes" : "No", l.whatsapp_consent ? "Yes" : "No",
    l.follow_up_at, l.created_at,
  ]);
  await audit(admin, "lead.export", "lead", null, { count: rows.length });
  const date = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + toCsv(headers, rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="prixa-leads-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
