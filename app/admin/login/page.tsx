import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-[var(--radius-md)] border border-line bg-surface p-8">
        <p className="font-display text-xl font-extrabold tracking-tight">
          Prixa <span className="text-primary">CRM</span>
        </p>
        <h1 className="mt-6 font-display text-2xl font-extrabold">Sign in</h1>
        <p className="mt-1 text-sm text-ink-2">For the Prixa Media team only.</p>
        <div className="mt-6">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
