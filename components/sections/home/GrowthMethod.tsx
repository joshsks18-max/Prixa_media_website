"use client";

import { useEffect, useRef } from "react";
import { growthMethod } from "@/config/content";

/**
 * The Prixa Growth Method. Scroll-linked progress (GSAP ScrollTrigger, scrubbed, never pinned):
 * desktop shows a horizontal track, mobile a vertical timeline. All stages are fully visible
 * without JavaScript and for reduced-motion users.
 */
export function GrowthMethod() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const mm = gsap.matchMedia();
      mm.add(
        {
          desktop: "(min-width: 1024px)",
          mobile: "(max-width: 1023.98px)",
          reduce: "(prefers-reduced-motion: reduce)",
        },
        (c) => {
          const { desktop, reduce } = c.conditions as { desktop: boolean; reduce: boolean };
          if (reduce) return;
          const stages = gsap.utils.toArray<HTMLElement>("[data-stage]", el);
          const fill = el.querySelector<HTMLElement>(desktop ? "[data-fill-x]" : "[data-fill-y]");
          if (!fill) return;
          gsap.set(stages, { attr: { "data-on": "false" } });
          gsap.fromTo(
            fill,
            desktop ? { scaleX: 0 } : { scaleY: 0 },
            {
              ...(desktop ? { scaleX: 1 } : { scaleY: 1 }),
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: desktop ? "top 70%" : "top 75%",
                end: desktop ? "bottom 55%" : "bottom 70%",
                scrub: 0.6,
                onUpdate(self) {
                  stages.forEach((s, i) => {
                    const threshold = i / stages.length + 0.02;
                    s.dataset.on = self.progress >= threshold ? "true" : "false";
                  });
                },
              },
            },
          );
        },
      );
      ctx = mm;
    })();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  return (
    <div ref={root} className="relative">
      {/* Desktop track */}
      <div aria-hidden="true" className="absolute left-0 right-0 top-[27px] hidden h-px bg-line lg:block">
        <div data-fill-x className="h-full origin-left bg-primary" />
      </div>
      {/* Mobile track */}
      <div aria-hidden="true" className="absolute bottom-6 left-[27px] top-6 w-px bg-line lg:hidden">
        <div data-fill-y className="h-full w-full origin-top bg-primary" />
      </div>
      <ol className="relative grid gap-10 lg:grid-cols-5 lg:gap-8">
        {growthMethod.stages.map((s) => (
          <li key={s.n} data-stage data-on="true" className="group relative flex gap-6 lg:block">
            <span
              aria-hidden="true"
              className="relative z-10 inline-flex size-14 shrink-0 items-center justify-center rounded-full border border-line bg-bg font-display text-base font-bold text-ink-2 transition-[background-color,border-color,color] duration-500 group-data-[on=true]:border-primary group-data-[on=true]:bg-primary group-data-[on=true]:text-on-primary"
            >
              {s.n}
            </span>
            <div className="transition-opacity duration-500 group-data-[on=false]:opacity-45 lg:mt-7">
              <h3 className="text-h3">
                <span className="sr-only">Stage {s.n}: </span>
                {s.title}
              </h3>
              <p className="mt-2.5 text-[0.9375rem] text-ink-2">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
