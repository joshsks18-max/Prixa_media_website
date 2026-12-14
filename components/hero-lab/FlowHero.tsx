"use client";

import { useEffect, useRef } from "react";
import { HeroCopy } from "./HeroCopy";

/**
 * "Chaos to growth": thousands of particles drift in a noisy field on the left and gradually
 * line up into a single rising trajectory on the right. Canvas 2D, no WebGL, paused offscreen.
 */
function FlowCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75);
    let w = 0;
    let h = 0;
    const N = mobile ? 520 : 1500;
    type P = { x: number; seed: number; speed: number; lane: number; size: number };
    const ps: P[] = [];
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    for (let i = 0; i < N; i++)
      ps.push({ x: Math.random(), seed: rand(0, 1000), speed: rand(0.0007, 0.0019), lane: rand(-1, 1), size: rand(0.9, 2.2) });

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#070c18";
      ctx.fillRect(0, 0, w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Target trajectory: low on the left, rising steeply to the top right.
    const curve = (x: number) => {
      const baseY = mobile ? 0.98 : 0.78;
      const topY = mobile ? 0.7 : 0.16;
      const k = Math.pow(x, 2.2);
      return baseY + (topY - baseY) * k;
    };
    const startX = mobile ? 0 : 0.38;

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const colour = (t: number) => {
      // blue (#4a72ff) -> orange (#ff7a00)
      const r = Math.round(lerp(74, 255, t));
      const g = Math.round(lerp(114, 122, t));
      const b = Math.round(lerp(255, 0, t));
      return `rgb(${r},${g},${b})`;
    };

    let raf = 0;
    let running = true;
    let time = 0;
    const draw = () => {
      time += 1;
      ctx.fillStyle = "rgba(7,12,24,0.16)";
      ctx.fillRect(0, 0, w, h);
      for (const p of ps) {
        p.x += p.speed;
        if (p.x > 1) {
          p.x = 0;
          p.lane = rand(-1, 1);
          p.seed = rand(0, 1000);
        }
        const chaos = Math.pow(1 - p.x, 1.6);
        const n =
          Math.sin(p.seed + time * 0.012 + p.x * 9) * 0.6 + Math.sin(p.seed * 1.7 + time * 0.007 - p.x * 5) * 0.4;
        const spread = (mobile ? 0.16 : 0.4) * chaos + 0.012;
        const y = curve(p.x) + (p.lane * 0.7 + n * 0.5) * spread;
        const px = (startX + (1 - startX) * p.x) * w + n * chaos * 30;
        const py = y * h;
        ctx.fillStyle = colour(Math.min(1, p.x * 1.15));
        ctx.globalAlpha = 0.4 + 0.6 * (1 - chaos);
        ctx.fillRect(px, py, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      if (running) raf = requestAnimationFrame(draw);
    };

    if (reduced) {
      for (let i = 0; i < 120; i++) draw();
      running = false;
    } else {
      raf = requestAnimationFrame(draw);
    }

    const io = new IntersectionObserver(([e]) => {
      if (reduced) return;
      if (e.isIntersecting && !running) {
        running = true;
        raf = requestAnimationFrame(draw);
      } else if (!e.isIntersecting) {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(canvas);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full" />;
}

export function FlowHero() {
  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden bg-[#070c18]">
      <FlowCanvas />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#070c18_0%,rgba(7,12,24,0.85)_32%,transparent_60%)] max-md:bg-[linear-gradient(180deg,rgba(7,12,24,0.92)_0%,rgba(7,12,24,0.7)_55%,transparent_80%)]"
      />
      <div className="container-x relative pb-64 pt-14 md:pt-20 lg:flex lg:min-h-[calc(100svh-76px)] lg:items-center lg:pb-20">
        <div className="max-w-[40rem]">
          <HeroCopy tone="dark" />
          <p className="mt-10 inline-flex items-center gap-2 border-t border-white/10 pt-5 text-sm font-medium text-[#8b98b0]">
            <span className="size-1.5 rounded-full bg-[#ff7a00]" aria-hidden="true" />
            From scattered efforts to one clear direction.
          </p>
        </div>
      </div>
    </section>
  );
}
