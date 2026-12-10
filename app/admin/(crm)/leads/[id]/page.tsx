import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { Card, PageTitle, StatusBadge, formatIst, toIstLocalInput } from "@/components/admin/ui";
import { sourceLabel, statusMeta, type LeadStatus } from "@/lib/crm/status";
import {
  ArchiveButton,
  CompleteReminderButton,
  DeleteLeadForm,
  LeadDetailsForm,
  LogContactForm,
  NoteForm,
  ReminderForm,
} from "@/components/admin/LeadForms";
import { Icon, WhatsAppGlyph } from "@/components/ui/Icon";
import { buttonClasses } from "@/components/ui/Button";
import { brand } from "@/config/brand";

export const metadata = { title: "Lead" };

export default function LeadPage({ params }: PageProps<"/admin/leads/[id]">) {
  return (
    <Suspense fallback={<p className="text-ink-2">Loading lead…</p>}>
      <Lead params={params} />
    </Suspense>
  );
}

async function Lead({ params }: { params: PageProps<"/admin/leads/[id]">["params"] }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [{ data: lead }, { data: notes }, { data: history }, { data: reminders }, { data: consents }, { data: logs }, { data: jobs }] = await Promise.all([
    supabase.from("leads").select("*").eq("id", id).maybeSingle(),
    supabase.from("lead_notes").select("id, body, created_at").eq("lead_id", id).order("created_at", { ascending: false }),
    supabase.from("lead_status_history").select("id, from_status, to_status, created_at").eq("lead_id", id).order("created_at", { ascending: false }),
    supabase.from("follow_up_reminders").select("id, due_at, note, completed_at").eq("lead_id", id).order("due_at"),
    supabase.from("consent_records").select("id, consent_type, granted, wording, source, created_at").eq("lead_id", id).order("created_at", { ascending: false }),
    supabase.from("communication_logs").select("id, channel, direction, status, summary, created_at").eq("lead_id", id).order("created_at", { ascending: false }).limit(50),
    supabase.from("communication_jobs").select("id, channel, kind, status, scheduled_for, attempts, last_error").eq("lead_id", id).order("scheduled_for"),
  ]);
  if (!lead) notFound();

  const first = String(lead.full_name).split(/\s+/)[0];
  const waText = encodeURIComponent(`Hi ${first}, this is ${brand.name} following up on your enquiry (${lead.reference}).`);
  // Opens a chat the owner sends manually from their own WhatsApp; not an automated message.
  const waHref = `https://wa.me/${String(lead.phone_e164).replace(/^\+/, "")}?text=${waText}`;
  const mailHref = `mailto:${lead.email}?subject=${encodeURIComponent(`Your enquiry with ${brand.name} (${lead.reference})`)}`;
  const now = new Date();

  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/admin/leads" className="inline-flex items-center gap-1 text-ink-2 hover:text-primary">
          <Icon name="arrow-left" size={16} /> All leads
        </Link>
      </p>
      <PageTitle
        title={lead.full_name}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{lead.business_name || "No business name"}</span>
            <span>{lead.reference}</span>
            <span>{sourceLabel[lead.source] ?? lead.source}</span>
            <span>Received {formatIst(lead.created_at)}</span>
            <StatusBadge status={lead.status} />
            {lead.archived_at ? <span className="rounded-full border border-line px-2 py-0.5 text-xs">Archived</span> : null}
          </span>
        }
        actions={
          <>
            <a href={`tel:${lead.phone_e164}`} className={buttonClasses("primary", "sm")}>
              <Icon name="phone" size={16} /> Call
            </a>
            {waHref ? (
              <a href={waHref} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "sm")}>
                <WhatsAppGlyph size={16} /> WhatsApp
              </a>
            ) : null}
            <a href={mailHref} className={buttonClasses("secondary", "sm")}>
              <Icon name="mail" size={16} /> Email
            </a>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Enquiry" id="enquiry">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Item label="Phone" value={<a className="hover:text-primary" href={`tel:${lead.phone_e164}`}>{lead.phone_e164}</a>} />
              <Item label="Email" value={<a className="break-all hover:text-primary" href={`mailto:${lead.email}`}>{lead.email}</a>} />
              <Item label="Services" value={(lead.services as string[]).join(", ") || "—"} />
              <Item label="Campaign" value={[lead.utm_source, lead.utm_medium, lead.utm_campaign].filter(Boolean).join(" / ") || "—"} />
              <Item label="Landing page" value={lead.landing_page || "—"} />
              <Item label="Last contacted" value={formatIst(lead.last_contacted_at)} />
              <div className="sm:col-span-2">
                <Item label="Business challenges" value={<span className="whitespace-pre-wrap">{lead.challenges || "—"}</span>} />
              </div>
            </dl>
          </Card>

          <Card title="Log a contact" id="log">
            <LogContactForm id={lead.id} />
          </Card>

          <Card title="Notes" id="notes">
            <NoteForm id={lead.id} />
            {notes?.length ? (
              <ul className="mt-5 space-y-3">
                {notes.map((n) => (
                  <li key={n.id} className="rounded-[var(--radius-sm)] bg-bg-2 p-3 text-sm">
                    <p className="whitespace-pre-wrap">{n.body}</p>
                    <p className="mt-1 text-xs text-ink-2">{formatIst(n.created_at)}</p>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>

          <Card title="Communication history" id="comms">
            {logs?.length ? (
              <ol className="space-y-3 text-sm">
                {logs.map((c) => (
                  <li key={c.id} className="flex gap-3">
                    <span aria-hidden className="mt-0.5 text-ink-2">{c.direction === "inbound" ? "←" : "→"}</span>
                    <div>
                      <p>
                        <span className="font-semibold capitalize">{c.channel}</span> · {c.summary || c.status}
                      </p>
                      <p className="text-xs text-ink-2">
                        {c.direction === "inbound" ? "Received" : "Sent / logged"} {formatIst(c.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-ink-2">No messages yet.</p>
            )}
            {jobs?.length ? (
              <div className="mt-6">
                <h3 className="text-sm font-semibold">Automated messages</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-ink-2">
                  {jobs.map((j) => (
                    <li key={j.id}>
                      {j.kind.replace(/_/g, " ")} by {j.channel}: <span className="font-medium text-ink">{j.status}</span>
                      {j.status === "pending" ? ` (scheduled ${formatIst(j.scheduled_for)})` : ""}
                      {j.last_error && j.status !== "sent" ? ` · ${j.last_error}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Status and follow-up" id="status">
            <LeadDetailsForm id={lead.id} status={lead.status} followUp={toIstLocalInput(lead.follow_up_at)} paused={lead.automation_paused} />
          </Card>

          <Card title="Reminders" id="reminders">
            <ReminderForm id={lead.id} />
            {reminders?.length ? (
              <ul className="mt-5 space-y-3 text-sm">
                {reminders.map((r) => {
                  const overdue = !r.completed_at && new Date(r.due_at) < now;
                  return (
                    <li key={r.id} className="flex items-start justify-between gap-3">
                      <div className={r.completed_at ? "text-ink-2 line-through" : ""}>
                        <p className={overdue ? "font-semibold text-danger" : ""}>
                          {overdue ? "▲ Overdue: " : r.completed_at ? "✓ " : ""}
                          {formatIst(r.due_at)}
                        </p>
                        {r.note ? <p className="text-ink-2">{r.note}</p> : null}
                      </div>
                      {!r.completed_at ? <CompleteReminderButton reminderId={r.id} /> : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </Card>

          <Card title="Consent" id="consent">
            <ul className="space-y-1.5 text-sm">
              <li>{lead.marketing_email_consent ? "✓" : "✕"} Email updates {lead.unsubscribed_at ? `(unsubscribed ${formatIst(lead.unsubscribed_at, false)})` : ""}</li>
              <li>{lead.whatsapp_consent ? "✓" : "✕"} WhatsApp messages</li>
            </ul>
            {consents?.length ? (
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer font-semibold text-primary">Consent records ({consents.length})</summary>
                <ul className="mt-2 space-y-2 text-ink-2">
                  {consents.map((c) => (
                    <li key={c.id}>
                      <span className="font-medium text-ink">{c.consent_type.replace("_", " ")}</span>: {c.granted ? "granted" : "not given / withdrawn"} via {c.source},{" "}
                      {formatIst(c.created_at)}
                      <span className="block text-xs">“{c.wording}”</span>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </Card>

          <Card title="Status history" id="history">
            <ol className="space-y-2 text-sm">
              {(history ?? []).map((h) => (
                <li key={h.id}>
                  {h.from_status ? `${statusMeta[h.from_status as LeadStatus]?.label ?? h.from_status} → ` : "Created as "}
                  <span className="font-semibold">{statusMeta[h.to_status as LeadStatus]?.label ?? h.to_status}</span>
                  <span className="block text-xs text-ink-2">{formatIst(h.created_at)}</span>
                </li>
              ))}
            </ol>
          </Card>

          <Card title="Manage" id="manage">
            <div className="space-y-4">
              <ArchiveButton id={lead.id} archived={Boolean(lead.archived_at)} />
              <DeleteLeadForm id={lead.id} reference={lead.reference} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{label}</dt>
      <dd className="mt-1 text-[0.9375rem]">{value}</dd>
    </div>
  );
}
