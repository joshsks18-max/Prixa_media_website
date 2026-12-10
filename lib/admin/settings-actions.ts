"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { automationSettingsSchema } from "@/lib/comm/settings";
import { audit } from "./audit";
import type { ActionResult } from "./lead-actions";

export async function saveAutomation(_prev: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const value = automationSettingsSchema.parse({
    email_confirmation: formData.get("email_confirmation") === "on",
    whatsapp_confirmation: formData.get("whatsapp_confirmation") === "on",
    followups: formData.get("followups") === "on",
    owner_notifications: formData.get("owner_notifications") === "on",
    owner_reminders: formData.get("owner_reminders") === "on",
  });
  const { error } = await admin.supabase
    .from("site_settings")
    .upsert({ key: "automation", value, updated_by: admin.user.id, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: "Could not save settings." };
  await audit(admin, "settings.automation", "site_settings", "automation", value);
  refresh();
  return { ok: true, message: "Automation settings saved." };
}
