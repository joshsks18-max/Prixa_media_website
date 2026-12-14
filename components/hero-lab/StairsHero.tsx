"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSyncExternalStore } from "react";

const noop = () => () => {};
import { services } from "@/config/services";
import { useTheme } from "@/components/theme/ThemeToggle";
import { HeroCopy } from "./HeroCopy";

const StairsScene = dynamic(() => import("./StairsScene"), { ssr: false });

export function StairsHero() {
  const theme = useTheme();
  const lowPower = useSyncExternalStore(
    noop,
    () => window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4,
    () => false,
  );
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--bg)_0%,var(--bg-2)_100%)]" />
      <div className="container-x grid-cols-site items-center gap-y-6 pb-16 pt-10 md:pt-16 lg:min-h-[calc(100svh-76px)] lg:pb-20">
        <div className="col-span-4 md:col-span-8 lg:col-span-6">
          <HeroCopy />
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-6">
          <div className="relative mx-auto aspect-[15/13] w-full max-w-[680px]">
            <div aria-hidden="true" className="absolute inset-[10%] rounded-full bg-[radial-gradient(closest-side,rgba(255,122,0,0.12),transparent)]" />
            <div className="absolute inset-0">
              <StairsScene theme={theme} lowPower={lowPower} />
            </div>
          </div>
          <ol className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Our four services">
            {services.map((s, i) => (
              <li key={s.slug}>
                <Link href={s.href} className="flex h-full flex-col rounded-2xl border border-line bg-surface px-3 py-2.5 text-sm font-semibold text-ink transition hover:border-[#ff7a00]">
                  <span className={`text-xs font-bold ${i === 3 ? "text-[#e06a00]" : "text-primary"}`}>0{i + 1}</span>
                  {s.name}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
