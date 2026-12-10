import type { Metadata } from "next";
import Link from "next/link";
import { serviceBySlug, services, type ServiceSlug } from "@/config/services";
import { brand } from "@/config/brand";
import { PageHero } from "@/components/sections/PageHero";
import { ServiceArt, ServiceMark } from "@/components/sections/ServiceMark";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { FaqSection } from "@/components/sections/FaqSection";
import { ConsultationBand } from "@/components/sections/ConsultationBand";
import { JsonLd, serviceJsonLd, faqJsonLd } from "@/lib/seo/jsonld";

export function serviceMetadata(slug: ServiceSlug): Metadata {
  const s = serviceBySlug(slug)!;
  return {
    title: s.seo.title,
    description: s.seo.description,
    alternates: { canonical: s.href },
    openGraph: { title: `${s.seo.title} | ${brand.name}`, description: s.seo.description, url: s.href, type: "website" },
  };
}

export function ServicePage({ slug }: { slug: ServiceSlug }) {
  const s = serviceBySlug(slug)!;
  const others = services.filter((o) => o.slug !== slug);

  return (
    <>
      <PageHero
        crumbs={[
          { name: "Services", path: "/services" },
          { name: s.name, path: s.href },
        ]}
        title={s.headline}
        lead={s.intro.map((p) => (
          <p key={p}>{p}</p>
        ))}
        actions={
          <>
            <ButtonLink href="/enquiry" size="lg" icon="arrow-right">
              Book a Free Consultation
            </ButtonLink>
            <ButtonLink href="#offerings" size="lg" variant="secondary">
              See what&apos;s included
            </ButtonLink>
          </>
        }
        visual={
          <div className="relative mx-auto max-w-md rounded-[var(--radius-lg)] border border-line bg-surface p-6">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ServiceMark motif={s.motif} className="size-8" />
              {s.name}
            </p>
            <ServiceArt motif={s.motif} className="mt-4 w-full" />
            <p className="mt-4 border-t border-line pt-4 text-[0.9375rem] text-ink-2">{s.keyBenefit}</p>
          </div>
        }
      />

      {/* Problems we solve */}
      <section aria-labelledby="problems-heading" className="section-y">
        <div className="container-x">
          <h2 id="problems-heading" className="text-h2 max-w-3xl">
            Problems we solve
          </h2>
          <ul className="mt-12 grid gap-x-10 gap-y-2 md:grid-cols-2">
            {s.problems.map((p, i) => (
              <li key={p.title} className="border-t border-line py-7">
                <Reveal delay={(i % 2) * 80}>
                  <h3 className="text-h3">{p.title}</h3>
                  <p className="mt-2.5 max-w-[46ch] text-ink-2">{p.body}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Offerings */}
      <section id="offerings" aria-labelledby="offerings-heading" className="section-y scroll-mt-24 bg-bg-2">
        <div className="container-x">
          <div className="grid-cols-site gap-y-5">
            <h2 id="offerings-heading" className="text-h2 col-span-4 md:col-span-8 lg:col-span-6">
              {s.name} services
            </h2>
            <p className="text-lead col-span-4 md:col-span-8 lg:col-span-5 lg:col-start-8 lg:self-end">
              Ten ways we can help. Choose one, or let us recommend the right combination after your consultation.
            </p>
          </div>
          <ul className="mt-12 border-t border-line-strong">
            {s.offerings.map((o) => (
              <li key={o.title} className="grid-cols-site gap-y-3 border-b border-line py-7 md:py-8">
                <h3 className="col-span-4 font-display text-xl font-bold text-ink md:col-span-3 lg:col-span-4">{o.title}</h3>
                <p className="col-span-4 text-ink-2 md:col-span-5 lg:col-span-4">{o.description}</p>
                <p className="col-span-4 flex gap-2.5 text-[0.9375rem] font-medium text-ink md:col-span-5 md:col-start-4 lg:col-span-4 lg:col-start-auto">
                  <Icon name="check" size={18} className="mt-0.5 shrink-0 text-primary" />
                  <span>
                    <span className="sr-only">Benefit: </span>
                    {o.benefit}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Who it's for + approach */}
      <section aria-labelledby="audience-heading" className="section-y">
        <div className="container-x grid-cols-site gap-y-14">
          <div className="col-span-4 md:col-span-8 lg:col-span-4">
            <h2 id="audience-heading" className="text-h2">
              Who this is for
            </h2>
            <ul className="mt-8 space-y-3">
              {s.audience.map((a) => (
                <li key={a} className="flex gap-3 text-ink">
                  <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  {a}
                </li>
              ))}
            </ul>
          </div>
          <div className="col-span-4 md:col-span-8 lg:col-span-7 lg:col-start-6">
            <h2 className="text-h2">Our approach</h2>
            <ol className="mt-8 space-y-0">
              {s.approach.map((step, i) => (
                <li key={step.title} className="relative flex gap-5 pb-8 last:pb-0">
                  {i < s.approach.length - 1 && (
                    <span aria-hidden="true" className="absolute bottom-0 left-[19px] top-10 w-px bg-line" />
                  )}
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-primary font-display text-sm font-bold text-primary">
                    {i + 1}
                  </span>
                  <div className="pt-1.5">
                    <h3 className="font-display text-lg font-bold text-ink">{step.title}</h3>
                    <p className="mt-1.5 text-ink-2">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Deliverables + benefits */}
      <section aria-labelledby="deliverables-heading" className="section-y bg-accent-bg/60">
        <div className="container-x grid-cols-site gap-y-12">
          <div className="col-span-4 md:col-span-8 lg:col-span-5">
            <h2 id="deliverables-heading" className="text-h2">
              What you receive
            </h2>
            <p className="mt-4 text-ink-2">Typical deliverables. Your proposal lists exactly what is included for your business.</p>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {s.deliverables.map((d) => (
                <li key={d} className="flex gap-3 py-3.5 text-ink">
                  <Icon name="check" size={18} className="mt-0.5 shrink-0 text-primary" />
                  {d}
                </li>
              ))}
            </ul>
          </div>
          <div className="col-span-4 md:col-span-8 lg:col-span-6 lg:col-start-7">
            <h2 className="text-h2">What it can change</h2>
            <p className="mt-4 text-ink-2">
              Results depend on your market and starting point, so we never promise specific numbers. These are the
              improvements we work toward.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {s.benefits.map((b) => (
                <li key={b.title} className="rounded-[var(--radius-md)] border border-line bg-surface p-6">
                  <h3 className="font-display text-lg font-bold text-ink">{b.title}</h3>
                  <p className="mt-2 text-[0.9375rem] text-ink-2">{b.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Connected services */}
      <section aria-labelledby="connected-heading" className="section-y">
        <div className="container-x">
          <h2 id="connected-heading" className="text-h2 max-w-3xl">
            Works even better with
          </h2>
          <p className="text-lead mt-5 max-w-2xl">
            {s.name} is one part of a connected growth system. Combine it with the other services when it makes sense for
            your business.
          </p>
          <ul className="mt-10 grid gap-4 md:grid-cols-3">
            {others.map((o) => (
              <li key={o.slug}>
                <Link
                  href={o.href}
                  className="group flex h-full flex-col rounded-[var(--radius-md)] border border-line p-6 transition-colors hover:border-primary"
                >
                  <ServiceMark motif={o.motif} className="size-11" />
                  <span className="mt-5 font-display text-lg font-bold text-ink group-hover:text-primary">{o.name}</span>
                  <span className="mt-2 flex-1 text-[0.9375rem] text-ink-2">{o.summary}</span>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    Explore
                    <Icon name="arrow-right" size={16} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <FaqSection items={s.faqs} title={`${s.name} questions`} muted />
      <div className="pt-[var(--section-y)]">
        <ConsultationBand
          headline={`Let's talk about your ${s.name.toLowerCase()} goals.`}
          body="Book a free 15-minute consultation. We'll understand your business and suggest the right next step."
        />
      </div>
      <JsonLd data={[serviceJsonLd(s), faqJsonLd(s.faqs)]} />
    </>
  );
}
