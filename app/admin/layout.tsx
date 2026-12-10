import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Prixa Media CRM" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-bg-2">{children}</div>;
}
