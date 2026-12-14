"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { services, type ServiceSlug } from "@/config/services";
import { HeroCopy } from "./HeroCopy";

/** Abstract, number-free mini illustrations: they show what we build, never results we can't promise. */
function Mini({ slug }: { slug: ServiceSlug }) {
  switch (slug) {
    case "personal-branding":
      return (
        <div className="flex h-full flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 40 40" className="size-10 shrink-0" aria-hidden="true">
              <circle cx="20" cy="20" r="17" fill="var(--accent-bg)" />
              <circle cx="20" cy="16" r="6" fill="var(--accent-soft)" />
              <path d="M9 32c2.5-6 7-8 11-8s8.5 2 11 8" fill="var(--accent-soft)" />
              <circle cx="20" cy="20" r="18.5" fill="none" stroke="#ff7a00" strokeWidth="2" pathLength={1} className="bh-ring" />
            </svg>
            <div className="flex-1 space-y-1.5">
              <div className="h-2 w-3/4 rounded bg-ink/70" />
              <div className="h-1.5 w-1/2 rounded bg-line-strong" />
            </div>
          </div>
          <div className="grid flex-1 grid-cols-3 gap-1.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bh-pop rounded-md bg-accent-bg" style={{ animationDelay: `${0.3 + i * 0.25}s` }}>
                <div className="m-1.5 h-1/2 rounded bg-[linear-gradient(135deg,var(--accent-soft),#ffb066)] opacity-70" />
              </div>
            ))}
          </div>
        </div>
      );
    case "digital-marketing":
      return (
        <div className="relative flex h-full items-end gap-1.5 pb-1">
          {[28, 40, 34, 52, 60, 74, 88].map((v, i) => (
            <div key={i} className="flex h-full flex-1 items-end rounded-t-md bg-accent-bg/60">
              <div
                className="bh-bar w-full rounded-t-md bg-[linear-gradient(180deg,var(--primary),var(--accent-soft))]"
                style={{ height: `${v}%`, animationDelay: `${i * 0.12}s` }}
              />
            </div>
          ))}
          <svg viewBox="0 0 100 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
            <path d="M2 48 L18 40 L32 43 L48 30 L62 25 L78 15 L96 4" fill="none" stroke="#ff7a00" strokeWidth="2" vectorEffect="non-scaling-stroke" pathLength={1} className="bh-draw" />
          </svg>
        </div>
      );
    case "web-development":
      return (
        <div className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-bg">
          <div className="flex items-center gap-1 border-b border-line px-2 py-1.5">
            <span className="size-1.5 rounded-full bg-[#ff7a00]" />
            <span className="size-1.5 rounded-full bg-line-strong" />
            <span className="size-1.5 rounded-full bg-line-strong" />
            <span className="ml-2 h-1.5 flex-1 rounded bg-line" />
          </div>
          <div className="flex flex-1 flex-col gap-1.5 p-2">
            <div className="bh-build h-[38%] rounded bg-[linear-gradient(120deg,var(--primary),var(--accent-soft))]" style={{ animationDelay: "0.2s" }} />
            <div className="grid flex-1 grid-cols-3 gap-1.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="bh-build rounded bg-accent-bg" style={{ animationDelay: `${0.6 + i * 0.2}s` }} />
              ))}
            </div>
          </div>
        </div>
      );
    case "business-automation":
      return (
        <svg viewBox="0 0 200 110" className="h-full w-full" aria-hidden="true">
          <path id="bh-wire" d="M30 55 C 70 55, 70 20, 100 20 S 130 55, 170 55" fill="none" stroke="var(--border-strong)" strokeWidth="2" strokeDasharray="4 5" />
          <path d="M30 55 C 70 55, 70 90, 100 90 S 130 55, 170 55" fill="none" stroke="var(--border-strong)" strokeWidth="2" strokeDasharray="4 5" />
          {[
            [30, 55],
            [100, 20],
            [100, 90],
            [170, 55],
          ].map(([x, y], i) => (
            <g key={i}>
              <rect x={x - 15} y={y - 12} width="30" height="24" rx="7" fill="var(--surface)" stroke={i === 3 ? "#ff7a00" : "var(--primary)"} strokeWidth="2" />
              <circle cx={x} cy={y} r="3.5" fill={i === 3 ? "#ff7a00" : "var(--primary)"} />
            </g>
          ))}
          <circle r="4.5" fill="#ff7a00">
            <animateMotion dur="2.4s" repeatCount="indefinite" path="M30 55 C 70 55, 70 20, 100 20 S 130 55, 170 55" />
          </circle>
          <circle r="4.5" fill="var(--primary)">
            <animateMotion dur="2.4s" begin="1.2s" repeatCount="indefinite" path="M30 55 C 70 55, 70 90, 100 90 S 130 55, 170 55" />
          </circle>
        </svg>
      );
  }
}

export function BentoHero() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setActive((n) => (n + 1) % 4), 2600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--bg)_0%,var(--bg-2)_100%)]" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-10 -z-10 size-[44rem] rounded-full bg-[radial-gradient(closest-side,rgba(255,122,0,0.10),transparent)]"
      />
      <div className="container-x grid-cols-site items-center gap-y-12 pb-16 pt-10 md:pt-16 lg:min-h-[calc(100svh-76px)] lg:pb-20">
        <div className="col-span-4 md:col-span-8 lg:col-span-6">
          <HeroCopy />
        </div>
        <ul className="col-span-4 grid grid-cols-2 gap-3 md:col-span-8 md:gap-4 lg:col-span-6" aria-label="Our four services">
          {services.map((s, i) => {
            const on = i === active;
            return (
              <li key={s.slug} className={i % 2 === 1 ? "lg:translate-y-8" : ""}>
                <Link
                  href={s.href}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className={`group flex aspect-[4/3.9] flex-col rounded-[22px] border bg-surface p-3.5 transition duration-500 md:p-5 ${
                    on
                      ? "-translate-y-1 border-[#ff7a00]/60 shadow-[0_24px_60px_-28px_rgba(255,122,0,0.55)]"
                      : "border-line shadow-[0_18px_40px_-30px_hsl(var(--shadow-color)/0.5)]"
                  }`}
                >
                  <div className="min-h-0 flex-1">
                    <Mini slug={s.slug} />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 md:mt-4">
                    <span className="text-[0.9rem] font-bold leading-tight text-ink md:text-base">{s.name}</span>
                    <span
                      aria-hidden="true"
                      className={`grid size-7 shrink-0 place-items-center rounded-full text-sm transition ${on ? "bg-[#ff7a00] text-white" : "bg-accent-bg text-primary"}`}
                    >
                      →
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <style>{`
        .bh-ring { stroke-dasharray: 1; stroke-dashoffset: 1; animation: bh-dash 3s ease-in-out infinite; transform: rotate(-90deg); transform-origin: 20px 20px; }
        .bh-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: bh-dash 3.2s ease-in-out infinite; }
        @keyframes bh-dash { 0% { stroke-dashoffset: 1; } 60%, 85% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -1; } }
        .bh-bar { transform-origin: bottom; animation: bh-grow 3.2s cubic-bezier(.22,1,.36,1) infinite; }
        @keyframes bh-grow { 0% { transform: scaleY(0.15); } 40%, 85% { transform: scaleY(1); } 100% { transform: scaleY(0.15); } }
        .bh-pop, .bh-build { animation: bh-pop 3.2s cubic-bezier(.22,1,.36,1) infinite both; }
        @keyframes bh-pop { 0% { opacity: 0; transform: translateY(8px) scale(.96); } 25%, 85% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-4px); } }
        @media (prefers-reduced-motion: reduce) { .bh-ring, .bh-draw, .bh-bar, .bh-pop, .bh-build { animation: none; stroke-dashoffset: 0; opacity: 1; transform: none; } }
      `}</style>
    </section>
  );
}
