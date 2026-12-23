import type { Metadata } from "next";
import { about } from "@/config/content";
import { PageHero } from "@/components/sections/PageHero";
import { OnboardingSteps } from "@/components/sections/OnboardingSteps";
import { ConsultationBand } from "@/components/sections/ConsultationBand";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { HeroPoster } from "@/components/three/HeroPoster";

export const metadata: Metadata = {
  title: { absolute: "About Prixa Media | Business Growth Agency in Chennai" },
  description:
    "Prixa Media is a founder-led business growth agency in Chennai combining personal branding, digital marketing, web development and intelligent automation for businesses across Tamil Nadu.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        crumbs={[{ name: "About Us", path: "/about" }]}
        title={about.headline}
        lead={<p>{about.story[0]}</p>}
        actions={
          <ButtonLink href="/enquiry" size="lg" icon="arrow-right">
            Book a Free Consultation
          </ButtonLink>
        }
        visual={<HeroPoster className="mx-auto w-full max-w-md" />}
      />

      <section aria-labelledby="story-heading" className="section-y">
        <div className="container-x grid-cols-site gap-y-10">
          <h2 id="story-heading" className="text-h2 col-span-4 md:col-span-8 lg:col-span-4">
            Our story
          </h2>
          <div className="col-span-4 space-y-6 text-lg leading-relaxed text-ink md:col-span-8 lg:col-span-7 lg:col-start-6">
            {about.story.slice(1).map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p className="font-display text-2xl font-bold text-primary">{about.signoff}</p>
          </div>
        </div>
      </section>

      <section aria-label="Mission and vision" className="px-3 sm:px-4">
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
          <div className="rounded-[var(--radius-lg)] bg-[#111C38] p-10 text-white md:p-14 dark:bg-surface">
            <h2 className="text-sm font-semibold text-[#A5C7FF]">Mission</h2>
            <p className="mt-6 font-display text-2xl font-bold leading-snug text-white md:text-3xl">{about.mission}</p>
          </div>
          <div className="rounded-[var(--radius-lg)] bg-primary p-10 text-on-primary md:p-14">
            <h2 className="text-sm font-semibold opacity-80">Vision</h2>
            <p className="mt-6 font-display text-2xl font-bold leading-snug md:text-3xl">{about.vision}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="values-heading" className="section-y">
        <div className="container-x">
          <h2 id="values-heading" className="text-h2 max-w-3xl">
            What we value
          </h2>
          <ul className="mt-12 grid border-l border-t border-line sm:grid-cols-2 lg:grid-cols-3">
            {about.values.map((v, i) => (
              <li key={v.title} className="border-b border-r border-line p-7 md:p-8">
                <Reveal delay={(i % 3) * 70}>
                  <h3 className="font-display text-lg font-bold text-ink">{v.title}</h3>
                  <p className="mt-2 text-[0.9375rem] text-ink-2">{v.body}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-label="How we work" className="section-y bg-bg-2">
        <div className="container-x grid gap-14 lg:grid-cols-2 lg:gap-20">
          {[about.philosophy, about.team].map((block) => (
            <div key={block.title}>
              <h2 className="text-h2">{block.title}</h2>
              <div className="mt-6 space-y-4 text-ink-2">
                {block.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <OnboardingSteps title="Working with us" />
      <ConsultationBand />
    </>
  );
}
