"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { hero } from "@/config/content";
import { services } from "@/config/services";
import { Icon } from "@/components/ui/Icon";
import { useTheme } from "@/components/theme/ThemeToggle";
import { HeroCopy } from "../HeroCopy";
import { ServiceLabels, type SceneProps } from "./kit";

const noop = () => () => {};

/** Same page layout as the current hero; only the 3D scene on the right changes. */
export function Hero3DShell({ Scene, glow = "var(--hero-glow)" }: { Scene: ComponentType<SceneProps>; glow?: string }) {
  const theme = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const env = useSyncExternalStore(
    noop,
    () =>
      `${window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4 ? 1 : 0}${window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0}`,
    () => "00",
  );
  const lowPower = env[0] === "1";
  const reducedMotion = env[1] === "1";

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--bg)_0%,var(--bg-2)_100%)]" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-60 [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_70%_60%_at_70%_40%,#000_10%,transparent_75%)]"
      />
      <div className="container-x grid-cols-site items-center gap-y-10 pb-16 pt-10 md:pt-16 lg:min-h-[calc(100svh-76px)] lg:pb-20">
        <div className="col-span-4 md:col-span-8 lg:col-span-6">
          <HeroCopy />
          <p className="mt-10 inline-flex items-center gap-2 border-t border-line pt-5 text-sm font-medium text-ink-2">
            <Icon name="map-pin" size={16} className="text-primary" />
            {hero.location}
          </p>
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-6">
          <div ref={box} className="relative mx-auto aspect-[15/14] w-full max-w-[680px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[8%] rounded-full"
              style={{ background: `radial-gradient(closest-side, ${glow}, transparent)` }}
            />
            <div className="absolute inset-0">
              <Scene theme={theme} lowPower={lowPower} reducedMotion={reducedMotion} running={visible} />
            </div>
            <ServiceLabels />
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-2 lg:hidden" aria-label="Our four services">
            {services.map((s) => (
              <li key={s.slug}>
                <Link
                  href={s.href}
                  className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink"
                >
                  <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary" />
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
