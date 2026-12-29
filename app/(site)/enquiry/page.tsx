import type { Metadata } from "next";
import { Suspense } from "react";
import { enquiryPage } from "@/config/content";
import { brand, whatsappHref } from "@/config/brand";
import { onboardingSteps } from "@/config/services";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { Icon, WhatsAppGlyph } from "@/components/ui/Icon";

export const metadata: Metadata = {
  title: "Book a Free Consultation",
  description:
    "Tell Prixa Media about your business and book a free 15-minute consultation. We respond within one business hour, Monday to Saturday, 9 AM to 6 PM IST.",
  alternates: { canonical: "/enquiry" },
};

export default function EnquiryPage() {
  return (
    <section aria-labelledby="page-heading" className="bg-[linear-gradient(180deg,var(--bg)_0%,var(--bg-2)_60%)]">
      <div className="container-x grid-cols-site gap-y-12 py-12 md:py-20">
        <div className="col-span-4 md:col-span-8 lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <Breadcrumbs items={[{ name: "Enquiry", path: "/enquiry" }]} />
            <h1 id="page-heading" className="text-display mt-6">
              {enquiryPage.headline}
            </h1>
            <p className="text-lead mt-6">{enquiryPage.body}</p>

            <div className="mt-10 border-t border-line pt-8 lg:band lg:rounded-[var(--radius-md)] lg:border-t-0 lg:p-6">
              <h2 className="font-display text-lg font-bold text-ink">What happens next</h2>
              <ol className="mt-5 space-y-4">
                {onboardingSteps.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-bg font-display text-sm font-bold text-primary">
                      {i + 1}
                    </span>
                    <span>
                      <span className="block font-semibold text-ink">{s.title}</span>
                      <span className="block text-sm text-ink-2">{s.body}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-10 rounded-[var(--radius-md)] border border-line paper p-6">
              <h2 className="font-display text-lg font-bold text-ink">Prefer to talk now?</h2>
              <ul className="mt-4 space-y-3 text-[0.9375rem]">
                <li>
                  <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 font-medium text-ink hover:text-primary">
                    <WhatsAppGlyph size={18} /> WhatsApp {brand.phone.display}
                  </a>
                </li>
                <li>
                  <a href={brand.phone.href} className="inline-flex items-center gap-2.5 font-medium text-ink hover:text-primary">
                    <Icon name="phone" size={18} /> Call {brand.phone.display}
                  </a>
                </li>
                <li>
                  <a href={brand.email.href} className="inline-flex items-center gap-2.5 break-all font-medium text-ink hover:text-primary">
                    <Icon name="mail" size={18} /> {brand.email.address}
                  </a>
                </li>
                <li className="flex items-start gap-2.5 text-ink-2">
                  <Icon name="clock" size={18} className="mt-0.5 shrink-0" />
                  <span>
                    {brand.hours.label}. We respond {brand.responseCommitment}; outside these hours, the response window
                    starts when we reopen.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-6 lg:col-start-7">
          <div className="rounded-[var(--radius-lg)] border border-line band p-5 shadow-[0_30px_80px_-50px_hsl(var(--shadow-color)/0.5)] md:p-10">
            <h2 className="sr-only">Enquiry form</h2>
            <Suspense fallback={<div className="min-h-[900px]" aria-busy="true" />}>
              <EnquiryForm />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}
