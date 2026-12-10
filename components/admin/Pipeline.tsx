"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { updateLeadStatus } from "@/lib/admin/lead-actions";
import { LEAD_STATUSES, statusMeta, type LeadStatus } from "@/lib/crm/status";

export type PipelineLead = { id: string; full_name: string; business_name: string; reference: string; status: LeadStatus; services: string[] };

export function Pipeline({ leads }: { leads: PipelineLead[] }) {
  const [optimistic, move] = useOptimistic(leads, (state, { id, status }: { id: string; status: LeadStatus }) =>
    state.map((l) => (l.id === id ? { ...l, status } : l)),
  );
  const [, start] = useTransition();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<LeadStatus | null>(null);
  const [announce, setAnnounce] = useState("");
  const [error, setError] = useState<string | null>(null);

  function change(lead: PipelineLead, status: LeadStatus) {
    if (lead.status === status) return;
    setError(null);
    start(async () => {
      move({ id: lead.id, status });
      const res = await updateLeadStatus(lead.id, status);
      if (!res.ok) setError(`${lead.full_name}: ${res.error}`);
      else setAnnounce(`${lead.full_name} moved to ${statusMeta[status].label}.`);
    });
  }

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      {error ? (
        <p role="alert" className="mb-4 text-sm text-danger">
          ✕ {error}
        </p>
      ) : null}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {LEAD_STATUSES.map((status) => {
          const col = optimistic.filter((l) => l.status === status);
          return (
            <section
              key={status}
              aria-labelledby={`col-${status}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(status);
              }}
              onDragLeave={() => setOver((o) => (o === status ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const lead = optimistic.find((l) => l.id === dragId);
                if (lead) change(lead, status);
                setDragId(null);
              }}
              className={`flex w-72 shrink-0 flex-col rounded-[var(--radius-md)] border bg-surface ${over === status ? "border-primary" : "border-line"}`}
            >
              <h2 id={`col-${status}`} className="flex items-center justify-between border-b border-line px-4 py-3 text-sm font-bold">
                <span>
                  <span aria-hidden className="mr-1.5 text-ink-2">{statusMeta[status].glyph}</span>
                  {statusMeta[status].label}
                </span>
                <span className="rounded-full bg-bg-2 px-2 py-0.5 text-xs tabular-nums">{col.length}</span>
              </h2>
              <ul className="flex min-h-24 flex-1 flex-col gap-2 p-3">
                {col.map((l) => (
                  <li
                    key={l.id}
                    draggable
                    onDragStart={() => setDragId(l.id)}
                    onDragEnd={() => setDragId(null)}
                    className={`cursor-grab rounded-[var(--radius-sm)] border border-line bg-bg p-3 text-sm active:cursor-grabbing ${dragId === l.id ? "opacity-50" : ""}`}
                  >
                    <Link href={`/admin/leads/${l.id}`} className="font-semibold hover:text-primary">
                      {l.full_name}
                    </Link>
                    <p className="text-xs text-ink-2">
                      {l.business_name || "—"} · {l.reference}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-2">{l.services.join(", ")}</p>
                    <label className="mt-2 block">
                      <span className="sr-only">Move {l.full_name} to</span>
                      <select
                        value={l.status}
                        onChange={(e) => change(l, e.target.value as LeadStatus)}
                        className="h-8 w-full rounded-[var(--radius-sm)] border border-line bg-surface px-2 text-xs"
                      >
                        {LEAD_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {statusMeta[s].label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </li>
                ))}
                {col.length === 0 ? <li className="py-4 text-center text-xs text-ink-2">No leads</li> : null}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
