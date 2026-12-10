import Link from "next/link";
import { problemsSection } from "@/config/content";
import { services } from "@/config/services";
import { Reveal } from "@/components/ui/Reveal";
import { ServiceMark } from "@/components/sections/ServiceMark";
import { Icon } from "@/components/ui/Icon";

export function Problems() {
  return (
    <section aria-labelledby="problems-heading" className="section-y">
      <div className="container-x">
        <div className="grid-cols-site gap-y-6">
          <h2 id="problems-heading" className="text-h2 col-span-4 md:col-span-6 lg:col-span-6">
            {problemsSection.headline}
          </h2>
          <p className="text-lead col-span-4 md:col-span-6 lg:col-span-5 lg:col-start-8 lg:self-end">{problemsSection.body}</p>
        </div>

        <ol className="mt-14 border-t border-line md:mt-20">
          {services.map((s, i) => (
            <li key={s.slug} className="border-b border-line">
              <Reveal className="grid-cols-site items-center gap-y-5 py-8 md:py-10">
                <div className="col-span-4 md:col-span-8 lg:col-span-6">
                  <p className="text-sm font-semibold text-ink-2">
                    <span className="sr-only">Challenge {i + 1}: </span>The problem
                  </p>
                  <h3 className="text-h3 mt-2">{s.problem.title}</h3>
                  <p className="mt-2 max-w-[44ch] text-ink-2">{s.problem.body}</p>
                </div>
                <div aria-hidden="true" className="col-span-4 flex items-center md:col-span-8 lg:col-span-2">
                  <svg viewBox="0 0 120 24" className="hidden h-6 w-full text-primary lg:block" fill="none">
                    <path d="M2 12h108" stroke="currentColor" strokeWidth="1.5" className="draw-line" />
                    <path d="m104 5 8 7-8 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <circle cx="2" cy="12" r="2.5" fill="currentColor" />
                  </svg>
                  <span className="inline-flex size-9 items-center justify-center rounded-full border border-line text-primary lg:hidden">
                    <Icon name="arrow-right" size={16} className="rotate-90" />
                  </span>
                </div>
                <div className="col-span-4 md:col-span-8 lg:col-span-4">
                  <Link
                    href={s.href}
                    className="group flex items-center gap-4 rounded-[var(--radius-md)] border border-line bg-surface p-4 transition-colors hover:border-primary"
                  >
                    <ServiceMark motif={s.motif} className="size-12 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-ink-2">Solution</span>
                      <span className="block font-display text-lg font-bold text-ink group-hover:text-primary">{s.name}</span>
                    </span>
                    <Icon name="arrow-right" size={18} className="shrink-0 text-ink-2 transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                  </Link>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
