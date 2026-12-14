"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { hero } from "@/config/content";
import { services } from "@/config/services";
import { HeroCopy } from "./HeroCopy";

const GLYPHS = "01<>/#%&*+=?ABCDEFGHKMNPRSTUVXYZ";

/** Scrambles random glyphs that settle, left to right, into the final text. */
function useDecode(text: string, startMs: number, durationMs: number, reduced: boolean) {
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const t0 = performance.now() + startMs;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / durationMs));
      const settled = Math.floor(p * text.length);
      let s = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        s += i < settled || ch === " " || ch === "." ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      setOut(s);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, startMs, durationMs, reduced]);
  return out;
}

const noop = () => () => {};
function useReducedMotion() {
  return useSyncExternalStore(
    noop,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** Cycles through the four services in a "decoding" status line. */
function DecodeTicker({ reduced }: { reduced: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % services.length), 2200);
    return () => window.clearInterval(id);
  }, [reduced]);
  const label = useDecode(services[i].name, 0, 700, reduced);
  return (
    <div className="inline-flex items-center gap-3 rounded-full border border-line bg-surface/80 px-4 py-2 font-mono text-sm text-ink-2 backdrop-blur">
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#ff7a00] opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-[#ff7a00]" />
      </span>
      <span>decoding</span>
      <span className="min-w-[11.5rem] text-left font-semibold text-ink" aria-live="off">
        {label}
      </span>
    </div>
  );
}

export function DecodeHero() {
  const reduced = useReducedMotion();
  const lead = useDecode(hero.headlineLead, 250, 900, reduced);
  const accent = useDecode(hero.headlineAccent, 900, 900, reduced);
  const svg = useRef<SVGPathElement>(null);

  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden">
      {/* Dot field that fades into a rising signal line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-70 [background-image:radial-gradient(var(--border-strong)_1px,transparent_1.5px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_45%,#000_20%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[38%] -z-10 size-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,122,0,0.10),transparent)]"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[16%] w-full md:h-[34%]"
      >
        <defs>
          <linearGradient id="dh-line" x1="0" x2="1">
            <stop offset="0" stopColor="var(--primary)" stopOpacity="0.15" />
            <stop offset="0.6" stopColor="var(--primary)" />
            <stop offset="1" stopColor="#ff7a00" />
          </linearGradient>
          <linearGradient id="dh-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#ff7a00" stopOpacity="0.12" />
            <stop offset="1" stopColor="#ff7a00" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 230 C 180 228, 260 200, 380 210 S 560 236, 680 190 S 860 150, 980 140 S 1200 60, 1440 20 L1440 260 L0 260 Z"
          fill="url(#dh-fill)"
          className="dh-fill"
        />
        <path
          ref={svg}
          d="M0 230 C 180 228, 260 200, 380 210 S 560 236, 680 190 S 860 150, 980 140 S 1200 60, 1440 20"
          fill="none"
          stroke="url(#dh-line)"
          strokeWidth="3"
          className="dh-line"
          pathLength={1}
        />
      </svg>

      <div className="container-x flex flex-col items-center pb-28 pt-14 md:pt-20 lg:min-h-[calc(100svh-76px)] lg:justify-center lg:pb-36">
        <div className="mb-8">
          <DecodeTicker reduced={reduced} />
        </div>
        <HeroCopy
          align="center"
          headline={
            <h1 id="hero-heading" className="text-hero mt-6">
              <span className="sr-only">
                {hero.headlineLead} {hero.headlineAccent}
              </span>
              <span aria-hidden="true" className="block tabular-nums">
                {lead}
              </span>
              <span aria-hidden="true" className="block bg-[linear-gradient(90deg,var(--primary),#ff7a00)] bg-clip-text text-transparent">
                {accent}
              </span>
            </h1>
          }
        />
      </div>
      <style>{`
        .dh-line { stroke-dasharray: 1; stroke-dashoffset: 1; animation: dh-draw 2.4s 0.6s cubic-bezier(.22,1,.36,1) forwards; }
        .dh-fill { opacity: 0; animation: dh-fade 1.4s 1.6s ease-out forwards; }
        @keyframes dh-draw { to { stroke-dashoffset: 0; } }
        @keyframes dh-fade { to { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) { .dh-line { animation: none; stroke-dashoffset: 0; } .dh-fill { animation: none; opacity: 1; } }
      `}</style>
    </section>
  );
}
