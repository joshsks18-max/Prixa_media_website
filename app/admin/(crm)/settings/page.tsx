import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/require-admin";
import { flags, serverEnv } from "@/lib/server-env";
import { parseAutomation } from "@/lib/comm/settings";
import { AutomationForm } from "@/components/admin/AutomationForm";
import { Card, PageTitle, formatIst } from "@/components/admin/ui";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageTitle title="Settings" description="Automations are off until you switch them on here and the provider is connected." />
      <Suspense fallback={<p className="text-ink-2">Loading settings…</p>}>
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  const admin = await requireAdmin();
  const f = flags();
  const env = serverEnv();
  const [{ data: s }, { data: logs }] = await Promise.all([
    admin.supabase.from("site_settings").select("value, updated_at").eq("key", "automation").maybeSingle(),
    admin.supabase.from("audit_logs").select("id, action, entity, entity_id, created_at").order("created_at", { ascending: false }).limit(30),
  ]);
  const value = parseAutomation(s?.value);
  const rows = [
    { key: "email_confirmation", label: "Email confirmation to new leads", help: "Sends a thank-you email with their reference and what happens next.", ready: f.email, needs: "Resend API key, verified domain and ENABLE_EMAIL_AUTOMATION" },
    { key: "whatsapp_confirmation", label: "WhatsApp confirmation (with consent)", help: "Sends your approved WhatsApp template to leads who ticked the WhatsApp box.", ready: f.whatsapp, needs: "WhatsApp Cloud API credentials, approved template and ENABLE_WHATSAPP_AUTOMATION" },
    { key: "owner_notifications", label: "Email me about every new lead", help: "An email to the owner address with the lead's details.", ready: f.email && Boolean(env.OWNER_NOTIFICATION_EMAIL), needs: "Resend and OWNER_NOTIFICATION_EMAIL" },
    { key: "followups", label: "Automatic follow-up emails", help: "Two gentle reminders, 2 and 5 business days later, only to leads who agreed to emails and have not been contacted yet.", ready: f.email && f.scheduledFollowups, needs: "Resend, CRON_SECRET, a scheduler and ENABLE_SCHEDULED_FOLLOWUPS" },
    { key: "owner_reminders", label: "Email me when reminders are due", help: "A digest of your due follow-up reminders.", ready: f.email && Boolean(env.OWNER_NOTIFICATION_EMAIL) && f.scheduledFollowups, needs: "Resend, OWNER_NOTIFICATION_EMAIL and the scheduler" },
  ] as const;

  const integrations = [
    ["Database and sign-in (Supabase)", f.supabase],
    ["Email (Resend)", f.email],
    ["WhatsApp Cloud API", f.whatsapp],
    [`AI assistant (${f.aiProvider === "gemini" ? "Gemini, free tier" : f.aiProvider === "groq" ? "Groq, free plan" : "Anthropic"})`, f.aiChatbot],
    ["Scheduled jobs", f.scheduledFollowups],
    ["Analytics (GA4 / Meta Pixel)", f.analytics],
    ["Spam check (Turnstile)", f.turnstile],
  ] as const;

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-6 xl:col-span-2">
        <Card title="Automations" id="automation">
          <AutomationForm value={value} rows={rows.map((r) => ({ ...r }))} />
          {s?.updated_at ? <p className="mt-4 text-xs text-ink-2">Last changed {formatIst(s.updated_at)}</p> : null}
        </Card>
        <Card title="Recent admin activity" id="audit">
          {logs?.length ? (
            <ul className="space-y-2 text-sm">
              {logs.map((l) => (
                <li key={l.id} className="flex justify-between gap-4">
                  <span>
                    <span className="font-medium">{l.action}</span> <span className="text-ink-2">{l.entity}</span>
                  </span>
                  <span className="shrink-0 text-ink-2">{formatIst(l.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-2">No activity yet.</p>
          )}
        </Card>
      </div>
      <div className="space-y-6">
        <Card title="Integrations" id="integrations">
          <ul className="space-y-2 text-sm">
            {integrations.map(([label, on]) => (
              <li key={label} className="flex items-center justify-between gap-3">
                <span>{label}</span>
                <span className={on ? "font-semibold text-success" : "text-ink-2"}>{on ? "✓ On" : "○ Off"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-2">Integrations are switched on with environment variables. See docs/INTEGRATIONS.md.</p>
        </Card>
        <Card title="Your account" id="account">
          <p className="text-sm">{admin.email}</p>
          <p className="mt-2 text-xs text-ink-2">Change your password from the Supabase dashboard (Authentication → Users). There is no public sign-up.</p>
        </Card>
      </div>
    </div>
  );
}
