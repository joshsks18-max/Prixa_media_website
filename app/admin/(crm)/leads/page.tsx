import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { applyLeadFilters, parseLeadFilters, type LeadFilters } from "@/lib/crm/filters";
import { LEAD_SOURCES, LEAD_STATUSES, sourceLabel, statusMeta } from "@/lib/crm/status";
import { enquiryServiceOptions } from "@/config/services";
import { EmptyState, PageTitle, StatusBadge, formatIst, inputCls, labelCls } from "@/components/admin/ui";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";

export const metadata = { title: "Leads" };
const PAGE_SIZE = 25;

export default function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  return (
    <Suspense fallback={<p className="text-ink-2">Loading leads…</p>}>
      <Leads searchParams={searchParams} />
    </Suspense>
  );
}

function qs(f: LeadFilters, patch: Partial<LeadFilters>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...f, ...patch })) if (v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

async function Leads({ searchParams }: { searchParams: PageProps<"/admin/leads">["searchParams"] }) {
  const { supabase } = await requireAdmin();
  const f = parseLeadFilters(await searchParams);
  const page = f.page ?? 1;
  const base = supabase
    .from("leads")
    .select("id, reference, full_name, business_name, email, phone_e164, services, status, source, follow_up_at, created_at", { count: "exact" });
  const { data, count, error } = await applyLeadFilters(base, f).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const now = new Date();
  const filtered = Boolean(f.q || f.status || f.source || f.service || f.view);

  return (
    <>
      <PageTitle
        title="Leads"
        description={count === null ? undefined : `${count} ${count === 1 ? "lead" : "leads"}${filtered ? " match these filters" : ""}.`}
        actions={
          <>
            <a href={`/api/admin/leads/export${qs(f, { page: undefined })}`} className={buttonClasses("secondary", "sm")}>
              Export CSV
            </a>
            <ButtonLink href="/admin/leads/new" size="sm" icon="plus" iconPosition="start">
              Add lead
            </ButtonLink>
          </>
        }
      />

      <form method="get" className="mb-6 grid gap-3 rounded-[var(--radius-md)] border border-line bg-surface p-4 md:grid-cols-3 xl:grid-cols-6">
        <div className="md:col-span-3 xl:col-span-2">
          <label htmlFor="q" className={labelCls}>
            Search
          </label>
          <input id="q" name="q" type="search" defaultValue={f.q} placeholder="Name, business, email, phone or PM-ref" className={`${inputCls} h-10`} />
        </div>
        <Select name="status" label="Status" value={f.status} options={LEAD_STATUSES.map((s) => [s, statusMeta[s].label])} />
        <Select name="service" label="Service" value={f.service} options={enquiryServiceOptions.map((s) => [s, s])} />
        <Select name="source" label="Source" value={f.source} options={LEAD_SOURCES.map((s) => [s, sourceLabel[s]!])} />
        <Select
          name="view"
          label="Show"
          value={f.view}
          empty="Active leads"
          options={[
            ["overdue", "Overdue follow-ups"],
            ["archived", "Archived"],
          ]}
        />
        <Select
          name="sort"
          label="Sort"
          value={f.sort}
          empty="Newest first"
          options={[
            ["oldest", "Oldest first"],
            ["follow_up", "Follow-up date"],
            ["name", "Name A–Z"],
          ]}
        />
        <div className="flex items-end gap-2 md:col-span-2 xl:col-span-5">
          <button type="submit" className={buttonClasses("primary", "sm")}>
            Apply filters
          </button>
          {filtered || f.sort ? (
            <Link href="/admin/leads" className={buttonClasses("ghost", "sm")}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {error ? (
        <EmptyState title="Could not load leads.">Refresh the page to try again.</EmptyState>
      ) : !data?.length ? (
        <EmptyState title={filtered ? "No leads match these filters." : "No leads yet."}>
          {filtered ? "Try a different search or clear the filters." : "Enquiries from the website will appear here."}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-line bg-surface">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <caption className="sr-only">Leads</caption>
            <thead className="border-b border-line bg-bg-2 text-xs uppercase tracking-wide text-ink-2">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Lead</th>
                <th scope="col" className="px-4 py-3 font-semibold">Contact</th>
                <th scope="col" className="px-4 py-3 font-semibold">Services</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 font-semibold">Follow-up</th>
                <th scope="col" className="px-4 py-3 font-semibold">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((l) => {
                const overdue = l.follow_up_at && new Date(l.follow_up_at) < now && !["won", "lost"].includes(l.status);
                return (
                  <tr key={l.id} className="align-top hover:bg-bg-2/60">
                    <td className="px-4 py-3">
                      <Link href={`/admin/leads/${l.id}`} className="font-semibold text-ink hover:text-primary">
                        {l.full_name}
                      </Link>
                      <div className="text-ink-2">{l.business_name || "—"}</div>
                      <div className="text-xs text-ink-2">{l.reference} · {sourceLabel[l.source] ?? l.source}</div>
                    </td>
                    <td className="px-4 py-3">
                      <a href={`tel:${l.phone_e164}`} className="block hover:text-primary">{l.phone_e164}</a>
                      <a href={`mailto:${l.email}`} className="block break-all text-ink-2 hover:text-primary">{l.email}</a>
                    </td>
                    <td className="px-4 py-3 text-ink-2">{(l.services as string[]).join(", ")}</td>
                    <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                    <td className={`px-4 py-3 ${overdue ? "font-semibold text-danger" : "text-ink-2"}`}>
                      {overdue ? <span aria-hidden>▲ </span> : null}
                      {formatIst(l.follow_up_at)}
                      {overdue ? <span className="sr-only"> (overdue)</span> : null}
                    </td>
                    <td className="px-4 py-3 text-ink-2">{formatIst(l.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 ? (
        <nav aria-label="Lead pages" className="mt-6 flex items-center justify-center gap-3 text-sm">
          {page > 1 ? <Link href={`/admin/leads${qs(f, { page: page - 1 })}`} className={buttonClasses("secondary", "sm")}>Previous</Link> : null}
          <span className="text-ink-2">Page {page} of {pages}</span>
          {page < pages ? <Link href={`/admin/leads${qs(f, { page: page + 1 })}`} className={buttonClasses("secondary", "sm")}>Next</Link> : null}
        </nav>
      ) : null}
    </>
  );
}

function Select({ name, label, value, options, empty = "All" }: { name: string; label: string; value?: string; options: [string, string][]; empty?: string }) {
  return (
    <div>
      <label htmlFor={name} className={labelCls}>
        {label}
      </label>
      <select id={name} name={name} defaultValue={value ?? ""} className={`${inputCls} h-10`}>
        <option value="">{empty}</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}
