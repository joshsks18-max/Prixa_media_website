import { Suspense } from "react";
import Link from "next/link";
import { AdminNav, NavList } from "@/components/admin/AdminNav";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { getAdmin } from "@/lib/auth/require-admin";
import { signOut } from "@/lib/admin/auth-actions";
import { publicFlags } from "@/lib/env";
import { NotConfigured } from "@/components/admin/ui";
import { redirect } from "next/navigation";
import { Icon } from "@/components/ui/Icon";

export const instant = false;

async function Account() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <div className="flex items-center gap-3 lg:flex-col lg:items-stretch">
      <p className="truncate text-xs text-ink-2" title={admin.email}>
        Signed in as <span className="font-medium text-ink">{admin.email}</span>
      </p>
      <form action={signOut}>
        <button type="submit" className="flex items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium text-ink-2 hover:bg-bg-2 hover:text-ink">
          <Icon name="logout" size={18} />
          Sign out
        </button>
      </form>
    </div>
  );
}

export default function CrmLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_1fr]">
      <a href="#admin-main" className="sr-only-focusable">
        Skip to content
      </a>
      <aside className="border-b border-line bg-surface px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-6 lg:border-b-0 lg:border-r lg:py-6">
        <div className="mb-3 flex items-center justify-between lg:mb-0">
          <Link href="/admin" className="font-display text-lg font-extrabold tracking-tight">
            Prixa <span className="text-primary">CRM</span>
          </Link>
          <ThemeToggle />
        </div>
        <Suspense fallback={<NavList path={null} />}>
          <AdminNav />
        </Suspense>
        <div className="mt-3 lg:mt-auto">
          <Suspense fallback={<div className="h-10" />}>{publicFlags.supabase ? <Account /> : null}</Suspense>
          <Link href="/" className="mt-2 block px-3 text-xs text-ink-2 underline">
            View website
          </Link>
        </div>
      </aside>
      <main id="admin-main" className="min-w-0 px-4 py-8 md:px-8 lg:px-10">
        {publicFlags.supabase ? children : <NotConfigured />}
      </main>
    </div>
  );
}
