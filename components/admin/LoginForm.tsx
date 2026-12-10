"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "@/lib/admin/auth-actions";
import { Button } from "@/components/ui/Button";
import { inputCls, labelCls } from "./ui";

export function LoginForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, undefined);
  return (
    <form action={action} className="space-y-5" noValidate>
      <div>
        <label htmlFor="email" className={labelCls}>
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className={`${inputCls} h-11`} aria-invalid={Boolean(state?.error)} />
      </div>
      <div>
        <label htmlFor="password" className={labelCls}>
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={`${inputCls} h-11`} aria-invalid={Boolean(state?.error)} />
      </div>
      {state?.error ? (
        <p role="alert" className="rounded-[var(--radius-sm)] border border-danger/40 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" loading={pending} className="w-full">
        Sign in
      </Button>
    </form>
  );
}
