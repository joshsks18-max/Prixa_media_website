import { z } from "zod";

/** Owner-controlled automation switches stored in site_settings('automation'). All default to off. */
export const automationSettingsSchema = z.object({
  email_confirmation: z.boolean().default(false),
  whatsapp_confirmation: z.boolean().default(false),
  followups: z.boolean().default(false),
  owner_notifications: z.boolean().default(false),
  owner_reminders: z.boolean().default(false),
});
export type AutomationSettings = z.infer<typeof automationSettingsSchema>;

export const defaultAutomation: AutomationSettings = automationSettingsSchema.parse({});

export function parseAutomation(value: unknown): AutomationSettings {
  const r = automationSettingsSchema.safeParse(value ?? {});
  return r.success ? r.data : defaultAutomation;
}
