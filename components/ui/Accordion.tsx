"use client";

import { useId, useState } from "react";
import { Icon } from "./Icon";

export interface AccordionItem {
  q: string;
  a: string;
}

/**
 * Accessible accordion (WAI-ARIA disclosure pattern). Answers stay in the HTML (good for search and
 * find-in-page); closed panels are collapsed with a CSS grid-rows transition and made inert.
 */
export function Accordion({ items, headingLevel = 3 }: { items: AccordionItem[]; headingLevel?: 2 | 3 | 4 }) {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();
  const H = `h${headingLevel}` as "h3";
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item, i) => {
        const isOpen = open === i;
        const btnId = `${base}-b${i}`;
        const panelId = `${base}-p${i}`;
        return (
          <div key={item.q}>
            <H className="m-0 text-base tracking-normal">
              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-6 py-5 text-left font-display text-[1.0625rem] font-bold text-ink transition-colors hover:text-primary md:text-lg"
              >
                {item.q}
                <span
                  aria-hidden="true"
                  className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-[background-color,border-color,transform] duration-300 ${
                    isOpen ? "rotate-45 border-primary bg-primary text-on-primary" : "border-line text-ink"
                  }`}
                >
                  <Icon name="plus" size={16} />
                </span>
              </button>
            </H>
            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              inert={!isOpen || undefined}
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-out)] ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="measure pb-6 pr-12 text-ink-2">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
