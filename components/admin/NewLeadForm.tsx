"use client";

import { useActionState } from "react";
import { createLead, type ActionResult } from "@/lib/admin/lead-actions";
import { Button } from "@/components/ui/Button";
import { FormMessage, inputCls, labelCls } from "./ui";

export function NewLeadForm() {
  const [state, action, pending] = useActionState<ActionResult | undefined, FormData>(createLead, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <F id="full_name" label="Full name" required />
      <F id="business_name" label="Business name" />
      <F id="phone" label="Phone" type="tel" required />
      <F id="email" label="Email" type="email" required />
      <div>
        <label htmlFor="source" className={labelCls}>
          Source
        </label>
        <select id="source" name="source" defaultValue="phone" className={`${inputCls} h-10`}>
          <option value="phone">Phone</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="email">Email</option>
          <option value="referral">Referral</option>
          <option value="manual">Other / manual</option>
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="challenges" className={labelCls}>
          What do they need?
        </label>
        <textarea id="challenges" name="challenges" rows={4} maxLength={4000} className={inputCls} />
      </div>
      <p className="text-xs text-ink-2 sm:col-span-2">
        Leads added here get no automated messages. Record their consent before adding them to any marketing.
      </p>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" loading={pending}>
          Create lead
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

function F({ id, label, type = "text", required }: { id: string; label: string; type?: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </label>
      <input id={id} name={id} type={type} required={required} className={`${inputCls} h-10`} />
    </div>
  );
}
