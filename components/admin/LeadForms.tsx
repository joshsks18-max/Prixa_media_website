"use client";

import { useActionState, useState, useTransition } from "react";
import {
  addNote,
  addReminder,
  completeReminder,
  deleteLead,
  logContact,
  setArchived,
  updateLeadDetails,
  type ActionResult,
} from "@/lib/admin/lead-actions";
import { LEAD_STATUSES, statusMeta } from "@/lib/crm/status";
import { Button } from "@/components/ui/Button";
import { FormMessage, inputCls, labelCls } from "./ui";

export function LeadDetailsForm({ id, status, followUp, paused }: { id: string; status: string; followUp: string; paused: boolean }) {
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(updateLeadDetails, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <div>
        <label htmlFor="status" className={labelCls}>
          Status
        </label>
        <select id="status" name="status" defaultValue={status} className={`${inputCls} h-10`}>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusMeta[s].glyph} {statusMeta[s].label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="follow_up_at" className={labelCls}>
          Next follow-up (IST)
        </label>
        <input id="follow_up_at" name="follow_up_at" type="datetime-local" defaultValue={followUp} className={`${inputCls} h-10`} />
      </div>
      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" name="automation_paused" defaultChecked={paused} className="mt-0.5 size-4 accent-[var(--primary)]" />
        <span>
          <span className="font-semibold">Pause automated follow-ups</span>
          <span className="block text-ink-2">No automatic follow-up emails will be sent to this lead.</span>
        </span>
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" loading={pending}>
          Save changes
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function NoteForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(addNote, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <label htmlFor="note-body" className="sr-only">
        New note
      </label>
      <textarea id="note-body" name="body" rows={3} maxLength={5000} required placeholder="Add a private note" className={inputCls} />
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" variant="secondary" loading={pending}>
          Add note
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function ReminderForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(addReminder, undefined);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
      <input type="hidden" name="id" value={id} />
      <div>
        <label htmlFor="due_at" className={labelCls}>
          Remind me (IST)
        </label>
        <input id="due_at" name="due_at" type="datetime-local" required className={`${inputCls} h-10`} />
      </div>
      <div>
        <label htmlFor="reminder-note" className={labelCls}>
          About
        </label>
        <input id="reminder-note" name="note" maxLength={1000} placeholder="e.g. Send proposal" className={`${inputCls} h-10`} />
      </div>
      <Button type="submit" size="sm" variant="secondary" loading={pending}>
        Add reminder
      </Button>
      <div className="sm:col-span-3">
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function CompleteReminderButton({ reminderId }: { reminderId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => void (await completeReminder(reminderId)))}
      className="rounded-full border border-line px-3 py-1 text-xs font-semibold hover:border-line-strong disabled:opacity-50"
    >
      {pending ? "Saving…" : "Mark done"}
    </button>
  );
}

export function LogContactForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(logContact, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <div>
          <label htmlFor="channel" className={labelCls}>
            Channel
          </label>
          <select id="channel" name="channel" className={`${inputCls} h-10`} defaultValue="phone">
            <option value="phone">Phone call</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">Email</option>
            <option value="meeting">Meeting</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="summary" className={labelCls}>
            Summary
          </label>
          <input id="summary" name="summary" required maxLength={2000} placeholder="e.g. Booked consultation for Friday" className={`${inputCls} h-10`} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="responded" className="size-4 accent-[var(--primary)]" />
        They replied or picked up (stops automated follow-ups)
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" variant="secondary" loading={pending}>
          Log contact
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function ArchiveButton({ id, archived }: { id: string; archived: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<ActionResult | undefined>();
  return (
    <div className="flex items-center gap-3">
      <Button type="button" size="sm" variant="secondary" icon="archive" iconPosition="start" loading={pending} onClick={() => start(async () => setMsg(await setArchived(id, !archived)))}>
        {archived ? "Restore lead" : "Archive lead"}
      </Button>
      <FormMessage state={msg} />
    </div>
  );
}

export function DeleteLeadForm({ id, reference }: { id: string; reference: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(deleteLead, undefined);
  if (!open)
    return (
      <Button type="button" size="sm" variant="danger" icon="trash" iconPosition="start" onClick={() => setOpen(true)}>
        Delete permanently
      </Button>
    );
  return (
    <form action={action} className="space-y-3 rounded-[var(--radius-sm)] border border-danger/40 p-4">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm">
        This deletes the lead, its notes, reminders, consent records and message history. It cannot be undone. Archive instead if you may need it later.
      </p>
      <div>
        <label htmlFor="confirm" className={labelCls}>
          Type <strong>{reference}</strong> to confirm
        </label>
        <input id="confirm" name="confirm" autoComplete="off" required className={`${inputCls} h-10`} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" variant="danger" loading={pending}>
          Delete lead
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
