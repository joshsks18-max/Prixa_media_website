import type { Metadata } from "next";
import Link from "next/link";
import { services } from "@/config/services";
import { servicesOverviewFaqs } from "@/config/faq";
import { PageHero } from "@/components/sections/PageHero";
import { ServicesGrid } from "@/components/sections/home/ServicesGrid";
import { OnboardingSteps } from "@/components/sections/OnboardingSteps";
import { FaqSection } from "@/components/sections/FaqSection";
import { ConsultationBand } from "@/components/sections/ConsultationBand";
import { ServiceMark } from "@/components/sections/ServiceMark";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { JsonLd, faqJsonLd } from "@/lib/seo/jsonld";

export const metadata: Metadata = {
  title: "Business Growth Services in Chennai",
  description:
    "Personal branding, digital marketing, web development and business automation from one Chennai-based team, planned as one connected growth strategy for businesses across Tamil Nadu.",
  alternates: { canonical: "/services" },
};

const flow = [
  { slug: "personal-branding", role: "Builds recognition and trust", next: "so your marketing lands with people who already know you." },
  { slug: "digital-marketing", role: "Brings the right people to you", next: "and sends them to a website built to convert." },
  { slug: "web-development", role: "Turns interest into action", next: "and captures every enquiry in one place." },
  { slug: "business-automation", role: "Follows up and frees your time", next: "so you can invest more in your brand and growth." },
] as const;

export default function ServicesPage() {
  return (
    <>
      <PageHero
        crumbs={[{ name: "Services", path: "/services" }]}
        title="Everything your business needs to grow, working together."
        lead={
          <p>
            Most growth problems are connected. A strong brand makes marketing cheaper, marketing works better with a
            website that converts, and automation makes sure no opportunity is lost. We plan all four around your
            business.
          </p>
        }
        actions={
          <>
            <ButtonLink href="/enquiry" size="lg" icon="arrow-right">
              Book a Free Consultation
            </ButtonLink>
            <ButtonLink href="#integrated" size="lg" variant="secondary">
              How they work together
            </ButtonLink>
          </>
        }
      />

      <ServicesGrid title="Four core services" />

      {/* Problem -> service -> benefit map */}
      <section aria-labelledby="map-heading" className="section-y">
        <div className="container-x">
          <h2 id="map-heading" className="text-h2 max-w-3xl">
            Which problem are you trying to solve?
          </h2>
          <div className="mt-10 overflow-hidden rounded-[var(--radius-md)] border border-line">
            <table className="w-full text-left text-[0.9375rem]">
              <caption className="sr-only">Business problems, the service that addresses each, and the benefits</caption>
              <thead className="hidden bg-bg-2 text-sm text-ink-2 md:table-header-group">
                <tr>
                  <th scope="col" className="px-6 py-4 font-semibold">The problem</th>
                  <th scope="col" className="px-6 py-4 font-semibold">The service</th>
                  <th scope="col" className="px-6 py-4 font-semibold">Business benefits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {services.map((s) => (
                  <tr key={s.slug} className="grid gap-2 p-6 md:table-row md:p-0">
                    <td className="font-display font-bold text-ink md:px-6 md:py-6 md:align-top">{s.problem.title}</td>
                    <td className="md:px-6 md:py-6 md:align-top">
                      <Link href={s.href} className="inline-flex items-center gap-2 font-semibold text-primary hover:underline">
                        <ServiceMark motif={s.motif} className="size-7" />
                        {s.name}
                      </Link>
                    </td>
                    <td className="text-ink-2 md:px-6 md:py-6 md:align-top">
                      {s.benefits.map((b) => b.title).join(", ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Integrated approach */}
      <section id="integrated" aria-labelledby="integrated-heading" className="section-y band scroll-mt-24">
        <div className="container-x grid-cols-site gap-y-12">
          <div className="col-span-4 md:col-span-8 lg:col-span-5">
            <h2 id="integrated-heading" className="text-h2">
              An integrated growth approach
            </h2>
            <p className="text-lead mt-5">
              Each service strengthens the next. You can start with one, and we will show you where the others could
              add value, without pushing a package.
            </p>
          </div>
          <ol className="col-span-4 md:col-span-8 lg:col-span-6 lg:col-start-7">
            {flow.map((f) => {
              const s = services.find((x) => x.slug === f.slug)!;
              return (
                <li key={f.slug} className="relative flex gap-5 pb-10 last:pb-0">
                  <span aria-hidden="true" className="absolute bottom-0 left-[23px] top-14 w-px bg-line-strong" />
                  <ServiceMark motif={s.motif} className="relative z-10 size-12 shrink-0" />
                  <div className="pt-1">
                    <h3 className="font-display text-lg font-bold text-ink">{s.name}</h3>
                    <p className="mt-1 text-ink-2">
                      <strong className="font-semibold text-ink">{f.role}</strong> {f.next}
                    </p>
                  </div>
                </li>
              );
            })}
            <li className="flex items-center gap-3 pl-1 text-sm font-semibold text-primary">
              <Icon name="arrow-left" size={16} className="rotate-90" />
              The cycle repeats, and each turn builds on the last.
            </li>
          </ol>
        </div>
      </section>

      <OnboardingSteps cards="blue" />
      <FaqSection items={servicesOverviewFaqs} muted />
      <div className="pt-[var(--section-y)]">
        <ConsultationBand />
      </div>
      <JsonLd data={faqJsonLd(servicesOverviewFaqs)} />
    </>
  );
}
