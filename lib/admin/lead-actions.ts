"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { audit } from "./audit";
import { LEAD_STATUSES } from "@/lib/crm/status";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const uuid = z.uuid();

export async function updateLeadStatus(leadId: string, status: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = z.object({ id: uuid, status: z.enum(LEAD_STATUSES) }).safeParse({ id: leadId, status });
  if (!p.success) return { ok: false, error: "Invalid status." };
  const { error } = await admin.supabase.from("leads").update({ status: p.data.status }).eq("id", p.data.id);
  if (error) return { ok: false, error: "Could not update the status. Try again." };
  await audit(admin, "lead.status", "lead", p.data.id, { status: p.data.status });
  refresh();
  return { ok: true, message: "Status updated." };
}

const detailsSchema = z.object({
  id: uuid,
  status: z.enum(LEAD_STATUSES),
  follow_up_at: z.string().max(40).optional(),
  automation_paused: z.boolean(),
});

/** follow_up_at arrives as a datetime-local value in IST. */
function istLocalToIso(v: string | undefined): string | null {
  if (!v) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(v);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!) - 330 * 60_000);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export async function updateLeadDetails(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = detailsSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    follow_up_at: (formData.get("follow_up_at") as string) || undefined,
    automation_paused: formData.get("automation_paused") === "on",
  });
  if (!p.success) return { ok: false, error: "Check the fields and try again." };
  const { error } = await admin.supabase
    .from("leads")
    .update({ status: p.data.status, follow_up_at: istLocalToIso(p.data.follow_up_at), automation_paused: p.data.automation_paused })
    .eq("id", p.data.id);
  if (error) return { ok: false, error: "Could not save. Try again." };
  await audit(admin, "lead.update", "lead", p.data.id, { status: p.data.status, automation_paused: p.data.automation_paused });
  refresh();
  return { ok: true, message: "Saved." };
}

export async function addNote(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = z.object({ id: uuid, body: z.string().trim().min(1).max(5000) }).safeParse({ id: formData.get("id"), body: formData.get("body") });
  if (!p.success) return { ok: false, error: "Write a note first (up to 5,000 characters)." };
  const { error } = await admin.supabase.from("lead_notes").insert({ lead_id: p.data.id, body: p.data.body, author_id: admin.user.id });
  if (error) return { ok: false, error: "Could not add the note." };
  refresh();
  return { ok: true, message: "Note added." };
}

export async function addReminder(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = z
    .object({ id: uuid, due_at: z.string().min(1), note: z.string().trim().max(1000) })
    .safeParse({ id: formData.get("id"), due_at: formData.get("due_at"), note: formData.get("note") ?? "" });
  const due = p.success ? istLocalToIso(p.data.due_at) : null;
  if (!p.success || !due) return { ok: false, error: "Choose a date and time for the reminder." };
  const { error } = await admin.supabase.from("follow_up_reminders").insert({ lead_id: p.data.id, due_at: due, note: p.data.note, created_by: admin.user.id });
  if (error) return { ok: false, error: "Could not add the reminder." };
  refresh();
  return { ok: true, message: "Reminder added." };
}

export async function completeReminder(reminderId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!uuid.safeParse(reminderId).success) return { ok: false, error: "Invalid reminder." };
  await admin.supabase.from("follow_up_reminders").update({ completed_at: new Date().toISOString() }).eq("id", reminderId);
  refresh();
  return { ok: true };
}

export async function logContact(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = z
    .object({ id: uuid, channel: z.enum(["phone", "whatsapp", "email", "meeting", "other"]), summary: z.string().trim().min(1).max(2000), responded: z.boolean() })
    .safeParse({ id: formData.get("id"), channel: formData.get("channel"), summary: formData.get("summary"), responded: formData.get("responded") === "on" });
  if (!p.success) return { ok: false, error: "Choose a channel and add a short summary." };
  const now = new Date().toISOString();
  await admin.supabase.from("communication_logs").insert({
    lead_id: p.data.id,
    channel: p.data.channel,
    direction: "outbound",
    status: "logged",
    summary: p.data.summary,
    created_by: admin.user.id,
  });
  await admin.supabase
    .from("leads")
    .update(p.data.responded ? { last_contacted_at: now, responded_at: now } : { last_contacted_at: now })
    .eq("id", p.data.id);
  refresh();
  return { ok: true, message: "Contact logged." };
}

export async function setArchived(leadId: string, archived: boolean): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!uuid.safeParse(leadId).success) return { ok: false, error: "Invalid lead." };
  await admin.supabase.from("leads").update({ archived_at: archived ? new Date().toISOString() : null }).eq("id", leadId);
  await audit(admin, archived ? "lead.archive" : "lead.unarchive", "lead", leadId);
  refresh();
  return { ok: true, message: archived ? "Lead archived." : "Lead restored." };
}

export async function deleteLead(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const confirm = String(formData.get("confirm") ?? "").trim().toUpperCase();
  if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid lead." };
  const { data: lead } = await admin.supabase.from("leads").select("reference").eq("id", id).maybeSingle();
  if (!lead) return { ok: false, error: "Lead not found." };
  if (confirm !== String(lead.reference).toUpperCase()) return { ok: false, error: `Type ${lead.reference} to confirm.` };
  const { error } = await admin.supabase.from("leads").delete().eq("id", id);
  if (error) return { ok: false, error: "Could not delete the lead." };
  await audit(admin, "lead.delete", "lead", id, { reference: lead.reference });
  redirect("/admin/leads");
}

const newLeadSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  business_name: z.string().trim().max(120),
  phone: z.string().trim().min(5).max(40),
  email: z.email().max(254),
  source: z.enum(["whatsapp", "phone", "email", "referral", "manual", "other"]),
  challenges: z.string().trim().max(4000),
});

/** Adds a lead that arrived outside the website (call, WhatsApp, referral). */
export async function createLead(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const p = newLeadSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) return { ok: false, error: "Check the name, phone and email." };
  const { normalizePhone } = await import("@/lib/validation/phone");
  const phone = normalizePhone(p.data.phone);
  if (!phone) return { ok: false, error: "Enter a valid phone number." };
  const { data, error } = await admin.supabase
    .from("leads")
    .insert({ full_name: p.data.full_name, business_name: p.data.business_name, phone_e164: phone, phone_raw: p.data.phone, email: p.data.email.toLowerCase(), source: p.data.source, challenges: p.data.challenges })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "Could not create the lead." };
  await audit(admin, "lead.create", "lead", data.id);
  redirect(`/admin/leads/${data.id}`);
}
