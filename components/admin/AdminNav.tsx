"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";

const items: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin", label: "Dashboard", icon: "grid" },
  { href: "/admin/leads", label: "Leads", icon: "list" },
  { href: "/admin/pipeline", label: "Pipeline", icon: "columns" },
  { href: "/admin/blog", label: "Blog", icon: "file" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
];

export function AdminNav() {
  return <NavList path={usePathname()} />;
}

/** Static fallback while the current path is unknown (inside Suspense on dynamic routes). */
export function NavList({ path }: { path: string | null }) {
  return (
    <nav aria-label="Dashboard">
      <ul className="flex gap-1 overflow-x-auto lg:flex-col">
        {items.map((it) => {
          const active = path !== null && (it.href === "/admin" ? path === "/admin" : path.startsWith(it.href));
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors ${
                  active ? "bg-accent-bg text-primary" : "text-ink-2 hover:bg-bg-2 hover:text-ink"
                }`}
              >
                <Icon name={it.icon} size={18} />
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
