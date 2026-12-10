import Link from "next/link";
import { services } from "@/config/services";
import { servicesSection } from "@/config/content";
import { ServiceArt } from "@/components/sections/ServiceMark";
import { Reveal } from "@/components/ui/Reveal";
import { Icon } from "@/components/ui/Icon";

/** Four equal service cards. Composition alternates (art above vs. beside) for rhythm, sizes stay equal. */
export function ServicesGrid({ headingAs = "h2", title = servicesSection.headline }: { headingAs?: "h2"; title?: string }) {
  const H = headingAs;
  return (
    <section aria-labelledby="services-heading" className="section-y bg-bg-2">
      <div className="container-x">
        <H id="services-heading" className="text-h2 max-w-3xl">
          {title}
        </H>
        <ul className="mt-12 grid gap-4 md:mt-16 md:grid-cols-2 md:gap-5">
          {services.map((s, i) => {
            const flip = i === 1 || i === 2;
            return (
              <li key={s.slug} className="flex">
                <Reveal delay={i % 2 ? 90 : 0} className="flex w-full">
                  <article className="group relative flex w-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-[0_30px_60px_-36px_hsl(var(--shadow-color)/0.5)] motion-reduce:hover:translate-y-0">
                    <div
                      className={`relative flex items-center justify-center bg-accent-bg/60 ${
                        flip ? "order-last border-t border-line" : "border-b border-line"
                      } h-56 md:h-64`}
                    >
                      <ServiceArt
                        motif={s.motif}
                        className="h-[86%] w-auto transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-7 md:p-9">
                      <h3 className="text-h3">
                        <Link href={s.href} className="after:absolute after:inset-0 after:content-['']">
                          {s.name}
                        </Link>
                      </h3>
                      <p className="mt-3 text-ink-2">{s.summary}</p>
                      <p className="mt-5 flex gap-2.5 border-t border-line pt-5 text-[0.9375rem] text-ink">
                        <Icon name="check" size={18} className="mt-0.5 shrink-0 text-primary" />
                        {s.keyBenefit}
                      </p>
                      <span className="mt-6 inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold text-primary">
                        Explore {s.name}
                        <Icon name="arrow-right" size={17} className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </article>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
