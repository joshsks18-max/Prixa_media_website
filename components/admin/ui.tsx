import type { ReactNode } from "react";
import { statusMeta, type LeadStatus } from "@/lib/crm/status";

export const inputCls =
  "mt-1.5 block w-full rounded-[var(--radius-sm)] border border-line-strong bg-surface px-3 py-2 text-[0.9375rem] text-ink placeholder:text-ink-2/60 focus:border-primary focus:outline-none aria-[invalid=true]:border-danger";
export const labelCls = "block text-sm font-semibold text-ink";

export function StatusBadge({ status }: { status: string }) {
  const m = statusMeta[status as LeadStatus];
  if (!m) return <span>{status}</span>;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${m.tone}`}>
      <span aria-hidden>{m.glyph}</span>
      {m.label}
    </span>
  );
}

export function Card({ title, children, actions, id }: { title?: ReactNode; children: ReactNode; actions?: ReactNode; id?: string }) {
  return (
    <section aria-labelledby={title && id ? `${id}-heading` : undefined} className="rounded-[var(--radius-md)] border border-line bg-surface">
      {title ? (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 id={id ? `${id}-heading` : undefined} className="font-display text-base font-bold">
            {title}
          </h2>
          {actions}
        </header>
      ) : null}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">{title}</h1>
        {description ? <p className="mt-2 text-ink-2">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-dashed border-line-strong bg-bg-2 px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {children ? <div className="mx-auto mt-2 max-w-lg text-sm text-ink-2">{children}</div> : null}
    </div>
  );
}

export function FormMessage({ state }: { state?: { ok: boolean; message?: string; error?: string } }) {
  if (!state) return null;
  if (state.ok && state.message)
    return (
      <p role="status" className="text-sm font-medium text-success">
        ✓ {state.message}
      </p>
    );
  if (!state.ok && state.error)
    return (
      <p role="alert" className="text-sm font-medium text-danger">
        ✕ {state.error}
      </p>
    );
  return null;
}

export function formatIst(iso: string | null | undefined, withTime = true) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

/** ISO → value for <input type="datetime-local"> in IST. */
export function toIstLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 330 * 60_000);
  return d.toISOString().slice(0, 16);
}

export function NotConfigured() {
  return (
    <div className="mx-auto max-w-xl rounded-[var(--radius-md)] border border-warning/40 bg-surface p-8">
      <h1 className="font-display text-2xl font-extrabold">Dashboard not connected yet</h1>
      <p className="mt-3 text-ink-2">
        The CRM needs a Supabase project. Add <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> and{" "}
        <code>SUPABASE_SERVICE_ROLE_KEY</code>, run the migrations and create your admin account. The steps are in <code>docs/DEPLOYMENT.md</code>.
      </p>
    </div>
  );
}
