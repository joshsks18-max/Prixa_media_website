import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { Card, EmptyState, PageTitle, StatusBadge, formatIst } from "@/components/admin/ui";
import { LEAD_STATUSES, sourceLabel, statusMeta } from "@/lib/crm/status";
import { ButtonLink } from "@/components/ui/Button";

export const metadata = { title: "Dashboard" };

const RANGES = { "7": 7, "30": 30, "90": 90, "365": 365 } as const;
type Metrics = {
  total: number;
  won: number;
  lost: number;
  overdue_followups: number;
  by_status: Record<string, number>;
  by_source: Record<string, number>;
  by_service: Record<string, number>;
  by_day: { day: string; n: number }[];
};

export default function DashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p className="text-ink-2">Loading dashboard…</p>}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const key = (typeof sp.range === "string" && sp.range in RANGES ? sp.range : "30") as keyof typeof RANGES;
  const days = RANGES[key];
  const to = new Date();
  const from = new Date(to.getTime() - days * 86_400_000);

  const [{ data: m, error }, { data: recent }, { data: due }] = await Promise.all([
    supabase.rpc("crm_metrics", { p_from: from.toISOString(), p_to: to.toISOString() }),
    supabase.from("leads").select("id, reference, full_name, business_name, status, created_at").is("archived_at", null).order("created_at", { ascending: false }).limit(6),
    supabase
      .from("follow_up_reminders")
      .select("id, due_at, note, lead_id, leads(reference, full_name)")
      .is("completed_at", null)
      .lte("due_at", new Date(to.getTime() + 86_400_000).toISOString())
      .order("due_at")
      .limit(8),
  ]);
  const metrics = (m ?? null) as Metrics | null;
  if (error || !metrics) return <EmptyState title="Could not load metrics.">Refresh the page. If this continues, check the Supabase connection.</EmptyState>;

  const decided = metrics.won + metrics.lost;
  const conversion = decided ? Math.round((metrics.won / decided) * 100) : null;
  const open = metrics.total - decided;

  return (
    <>
      <PageTitle
        title="Dashboard"
        description={`Enquiries received in the last ${days} days. Archived leads are excluded.`}
        actions={
          <nav aria-label="Date range" className="flex gap-1 rounded-full border border-line bg-surface p-1">
            {Object.keys(RANGES).map((r) => (
              <Link
                key={r}
                href={`/admin?range=${r}`}
                aria-current={r === key ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${r === key ? "bg-primary text-on-primary" : "text-ink-2 hover:text-ink"}`}
              >
                {r === "365" ? "1 year" : `${r} days`}
              </Link>
            ))}
          </nav>
        }
      />

      {metrics.total === 0 && (recent?.length ?? 0) === 0 ? (
        <EmptyState title="No enquiries yet">New enquiries from the website form and chatbot will appear here as soon as they are submitted.</EmptyState>
      ) : null}

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "New enquiries", value: metrics.total },
          { label: "Still open", value: open },
          { label: "Won / lost", value: `${metrics.won} / ${metrics.lost}` },
          { label: "Win rate (decided leads)", value: conversion === null ? "—" : `${conversion}%` },
        ].map((s) => (
          <div key={s.label} className="rounded-[var(--radius-md)] border border-line bg-surface p-5">
            <dt className="text-sm text-ink-2">{s.label}</dt>
            <dd className="mt-2 font-display text-3xl font-extrabold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      {metrics.overdue_followups > 0 ? (
        <p role="status" className="mt-4 flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border border-warning/40 bg-surface px-5 py-3 text-sm">
          <span aria-hidden className="text-warning">▲</span>
          <span>
            <strong>{metrics.overdue_followups}</strong> overdue follow-up{metrics.overdue_followups === 1 ? "" : "s"}.
          </span>
          <Link href="/admin/leads?view=overdue" className="font-semibold text-primary underline">
            Review overdue leads
          </Link>
        </p>
      ) : null}

      <div className="mt-8 grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Enquiries per day" id="per-day">
            <DailyChart data={metrics.by_day} from={from} days={days} />
          </Card>
          <div className="grid gap-6 md:grid-cols-2">
            <Card title="By status" id="by-status">
              <BarList rows={LEAD_STATUSES.map((s) => ({ label: statusMeta[s].label, value: metrics.by_status[s] ?? 0, glyph: statusMeta[s].glyph }))} />
            </Card>
            <Card title="By service" id="by-service">
              <BarList rows={Object.entries(metrics.by_service).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))} />
            </Card>
            <Card title="By source" id="by-source">
              <BarList rows={Object.entries(metrics.by_source).sort((a, b) => b[1] - a[1]).map(([k, value]) => ({ label: sourceLabel[k] ?? k, value }))} />
            </Card>
          </div>
        </div>
        <div className="space-y-6">
          <Card title="Latest leads" id="latest" actions={<Link href="/admin/leads" className="text-sm font-semibold text-primary">All leads</Link>}>
            {recent?.length ? (
              <ul className="divide-y divide-line">
                {recent.map((l) => (
                  <li key={l.id} className="py-3 first:pt-0 last:pb-0">
                    <Link href={`/admin/leads/${l.id}`} className="font-semibold hover:text-primary">
                      {l.full_name}
                    </Link>
                    <p className="text-sm text-ink-2">{l.business_name || "No business name"} · {formatIst(l.created_at)}</p>
                    <div className="mt-1.5">
                      <StatusBadge status={l.status} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-2">No leads yet.</p>
            )}
          </Card>
          <Card title="Reminders due" id="reminders">
            {due?.length ? (
              <ul className="space-y-3">
                {due.map((r) => {
                  const lead = (Array.isArray(r.leads) ? r.leads[0] : r.leads) as { reference: string; full_name: string } | null;
                  const overdue = new Date(r.due_at) < to;
                  return (
                    <li key={r.id} className="text-sm">
                      <Link href={`/admin/leads/${r.lead_id}`} className="font-semibold hover:text-primary">
                        {lead?.full_name ?? "Lead"}
                      </Link>
                      <p className={overdue ? "text-danger" : "text-ink-2"}>
                        {overdue ? "Overdue since " : "Due "}
                        {formatIst(r.due_at)}
                      </p>
                      {r.note ? <p className="text-ink-2">{r.note}</p> : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-ink-2">Nothing due in the next 24 hours.</p>
            )}
          </Card>
          <ButtonLink href="/admin/leads/new" variant="secondary" icon="plus" iconPosition="start" className="w-full">
            Add a lead manually
          </ButtonLink>
        </div>
      </div>
    </>
  );
}

function BarList({ rows }: { rows: { label: string; value: number; glyph?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-ink-2">No data for this period.</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span>
              {r.glyph ? <span aria-hidden className="mr-1.5 text-ink-2">{r.glyph}</span> : null}
              {r.label}
            </span>
            <span className="font-semibold tabular-nums">{r.value}</span>
          </div>
          <div aria-hidden className="mt-1 h-1.5 rounded-full bg-bg-2">
            <div className="h-full rounded-full bg-primary" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function DailyChart({ data, from, days }: { data: { day: string; n: number }[]; from: Date; days: number }) {
  const map = new Map(data.map((d) => [d.day, d.n]));
  const series: { day: string; n: number }[] = [];
  for (let i = 0; i <= days; i++) {
    const d = new Date(from.getTime() + i * 86_400_000 + 330 * 60_000).toISOString().slice(0, 10);
    if (!series.some((s) => s.day === d)) series.push({ day: d, n: map.get(d) ?? 0 });
  }
  const max = Math.max(1, ...series.map((s) => s.n));
  const total = series.reduce((a, s) => a + s.n, 0);
  const peak = Math.max(0, ...series.map((s) => s.n));
  const w = 100 / series.length;
  return (
    <figure>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-40 w-full" role="img" aria-label={`${total} enquiries over ${days} days, highest ${peak} in one day`}>
        {series.map((s, i) => (
          <rect key={s.day} x={i * w + w * 0.15} width={w * 0.7} y={40 - (s.n / max) * 38} height={(s.n / max) * 38} className="fill-primary" rx={0.4}>
            <title>{`${s.day}: ${s.n}`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="mt-2 flex justify-between text-xs text-ink-2">
        <span>{series[0]?.day}</span>
        <span>
          Peak {peak} per day · {total} total
        </span>
        <span>{series.at(-1)?.day}</span>
      </figcaption>
    </figure>
  );
}
