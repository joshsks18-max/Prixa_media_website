"use client";

import { useActionState } from "react";
import { saveAutomation } from "@/lib/admin/settings-actions";
import type { ActionResult } from "@/lib/admin/lead-actions";
import type { AutomationSettings } from "@/lib/comm/settings";
import { Button } from "@/components/ui/Button";
import { FormMessage } from "./ui";

type Row = { key: keyof AutomationSettings; label: string; help: string; ready: boolean; needs: string };

export function AutomationForm({ value, rows }: { value: AutomationSettings; rows: Row[] }) {
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(saveAutomation, undefined);
  return (
    <form action={action} className="space-y-4">
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.key} className="flex items-start gap-3 py-4 first:pt-0">
            <input id={r.key} name={r.key} type="checkbox" defaultChecked={value[r.key]} className="mt-1 size-4 accent-[var(--primary)]" />
            <label htmlFor={r.key} className="flex-1 text-sm">
              <span className="font-semibold">{r.label}</span>
              <span className="block text-ink-2">{r.help}</span>
              <span className={`mt-1 block text-xs font-medium ${r.ready ? "text-success" : "text-warning"}`}>
                {r.ready ? "✓ Provider connected" : `▲ Not connected: ${r.needs}. Nothing is sent until it is.`}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" loading={pending}>
          Save automation settings
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
