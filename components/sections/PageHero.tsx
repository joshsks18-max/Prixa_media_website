import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

/** Standard inner-page hero: breadcrumb, H1, lead, optional actions and visual. */
export function PageHero({
  crumbs,
  title,
  lead,
  actions,
  visual,
  id = "page-heading",
  tone = "blue",
}: {
  crumbs: { name: string; path: string }[];
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  visual?: ReactNode;
  id?: string;
  /** "band" puts the hero on tangerine, for pages with little tangerine below it. */
  tone?: "blue" | "band";
}) {
  return (
    <section aria-labelledby={id} className={`relative overflow-hidden ${
        tone === "band" ? "band" : "border-b border-line bg-[linear-gradient(180deg,var(--bg)_0%,var(--bg-2)_100%)]"
      }`}>
      <div className={`container-x grid-cols-site items-center gap-y-10 py-12 ${tone === "band" ? "md:py-10" : "md:py-20"}`}>
        <div className={`col-span-4 md:col-span-8 ${visual ? "lg:col-span-7" : "lg:col-span-9"}`}>
          <Breadcrumbs items={crumbs} />
          <h1 id={id} className="text-display mt-6">
            {title}
          </h1>
          {lead ? <div className="text-lead mt-6 max-w-[40rem] space-y-4">{lead}</div> : null}
          {actions ? <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{actions}</div> : null}
        </div>
        {visual ? <div className="col-span-4 md:col-span-8 lg:col-span-5">{visual}</div> : null}
      </div>
    </section>
  );
}
