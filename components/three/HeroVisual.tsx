"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { services, type ServiceSlug } from "@/config/services";
import { heroStore, useActiveService } from "@/lib/three/hero-store";
import { useTheme } from "@/components/theme/ThemeToggle";
import { HeroPoster } from "./HeroPoster";

const EcosystemScene = dynamic(() => import("./EcosystemScene"), { ssr: false });

/** Poster positions (percent of the visual box) used before the scene starts tracking labels. */
const POSTER_POS: Record<ServiceSlug, { left: string; top: string; place: "above" | "below" }> = {
  "personal-branding": { left: "19.7%", top: "30%", place: "above" },
  "digital-marketing": { left: "80.3%", top: "30%", place: "above" },
  "web-development": { left: "80.3%", top: "70%", place: "below" },
  "business-automation": { left: "19.7%", top: "70%", place: "below" },
};

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

type NavInfo = Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };

/**
 * Devices where the 3D scene isn't worth it: data saver on, a very slow connection, or very little memory
 * or CPU. They keep the static poster, which looks the same at rest and costs nothing to run.
 */
function shouldSkip3d() {
  const nav = navigator as NavInfo;
  return (
    Boolean(nav.connection?.saveData) ||
    /(^|-)2g$/.test(nav.connection?.effectiveType ?? "") ||
    (nav.deviceMemory ?? 8) <= 2 ||
    (nav.hardwareConcurrency ?? 8) <= 2
  );
}

function detectLowPower() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return (
    window.innerWidth < 768 ||
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4 ||
    Boolean(nav.connection?.saveData)
  );
}

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function HeroVisual({ enable3d }: { enable3d: boolean }) {
  const theme = useTheme();
  const active = useActiveService();
  const box = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"poster" | "3d">("poster");
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [env, setEnv] = useState({ lowPower: false, reducedMotion: false });

  // Decide whether to load 3D, after the page is idle so the headline and LCP are never delayed.
  useEffect(() => {
    if (!enable3d || shouldSkip3d() || !hasWebGL()) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = () => {
      setEnv({ lowPower: detectLowPower(), reducedMotion });
      setMode("3d");
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(start, { timeout: 1800 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = window.setTimeout(start, 600);
    return () => window.clearTimeout(t);
  }, [enable3d]);

  // Pause rendering when offscreen or when the tab is hidden.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Reset tracked label positions if we fall back to the poster.
  useEffect(() => {
    if (mode === "poster") {
      heroStore.labelEls.forEach((el, slug) => {
        el.dataset.tracked = "false";
        el.style.transform = "";
        el.style.left = POSTER_POS[slug].left;
        el.style.top = POSTER_POS[slug].top;
      });
    }
  }, [mode]);

  return (
    <div className="relative">
      <div ref={box} className="relative mx-auto aspect-[15/14] w-full max-w-[680px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,var(--hero-glow),transparent)]"
        />
        <HeroPoster
          className={`absolute inset-0 size-full transition-opacity duration-700 ${mode === "3d" && ready ? "opacity-0" : "opacity-100"}`}
        />
        {mode === "3d" && (
          <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
            <SceneBoundary onError={() => setMode("poster")}>
              <EcosystemScene
                theme={theme}
                lowPower={env.lowPower}
                reducedMotion={env.reducedMotion}
                running={visible && tabVisible}
                onReady={() => setReady(true)}
                onContextLost={() => {
                  setReady(false);
                  setMode("poster");
                }}
              />
            </SceneBoundary>
          </div>
        )}

        {/* Accessible service labels — real links outside the canvas, positioned over each module. */}
        <ul className="pointer-events-none absolute inset-0 hidden lg:block" aria-label="Our four services">
          {services.map((s) => {
            const pos = POSTER_POS[s.slug];
            const isActive = active === s.slug;
            return (
              <li
                key={s.slug}
                ref={(el) => {
                  if (el) heroStore.labelEls.set(s.slug, el);
                  else heroStore.labelEls.delete(s.slug);
                }}
                className="absolute size-0"
                style={{ left: pos.left, top: pos.top }}
              >
                <Link
                  href={s.href}
                  onPointerEnter={() => heroStore.setActive(s.slug)}
                  onPointerLeave={() => heroStore.setActive(null)}
                  onFocus={() => heroStore.setActive(s.slug)}
                  onBlur={() => heroStore.setActive(null)}
                  className={`pointer-events-auto absolute left-0 top-0 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold shadow-[0_8px_24px_-14px_hsl(var(--shadow-color)/0.5)] backdrop-blur-sm transition-colors duration-200 ${
                    pos.place === "above" ? "-translate-y-[calc(100%+46px)]" : "translate-y-[46px]"
                  } ${
                    isActive
                      ? "border-primary bg-primary text-on-primary"
                      : "border-line bg-surface/90 text-ink hover:border-primary"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${isActive ? "bg-on-primary" : "bg-primary"}`}
                  />
                  {s.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Mobile and tablet: the same links as a simple list below the visual. */}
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
  );
}
