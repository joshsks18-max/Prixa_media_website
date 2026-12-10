import type { Metadata } from "next";
import { Hero } from "@/components/sections/home/Hero";
import { Problems } from "@/components/sections/home/Problems";
import { ServicesGrid } from "@/components/sections/home/ServicesGrid";
import { GrowthMethod } from "@/components/sections/home/GrowthMethod";
import { WhyPrixa } from "@/components/sections/home/WhyPrixa";
import { FaqSection } from "@/components/sections/FaqSection";
import { ConsultationBand } from "@/components/sections/ConsultationBand";
import { growthMethod } from "@/config/content";
import { homeFaqs } from "@/config/faq";
import { flags } from "@/lib/server-env";
import { JsonLd, faqJsonLd } from "@/lib/seo/jsonld";

export const metadata: Metadata = {
  title: { absolute: "Prixa Media | Business Growth Agency in Chennai, Tamil Nadu" },
  description:
    "Prixa Media helps businesses across Tamil Nadu grow through personal branding, digital marketing, web development and business automation. Book a free 15-minute consultation.",
  alternates: { canonical: "/" },
};

export default function Home() {
  const f = flags();
  return (
    <>
      <Hero enable3d={f.advanced3d} />
      <Problems />
      <ServicesGrid />
      <section aria-labelledby="method-heading" className="section-y">
        <div className="container-x">
          <div className="grid-cols-site mb-14 gap-y-5 md:mb-20">
            <h2 id="method-heading" className="text-h2 col-span-4 md:col-span-6">
              {growthMethod.title}
            </h2>
            <p className="text-lead col-span-4 md:col-span-6 lg:col-span-5 lg:col-start-8 lg:self-end">{growthMethod.intro}</p>
          </div>
          <GrowthMethod />
        </div>
      </section>
      <WhyPrixa />
      <FaqSection items={homeFaqs} muted lead="Straight answers about how we work, pricing and response times." />
      <div className="pt-[var(--section-y)]">
        <ConsultationBand />
      </div>
      <JsonLd data={faqJsonLd(homeFaqs)} />
    </>
  );
}
