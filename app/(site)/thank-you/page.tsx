import type { Metadata } from "next";
import { thankYou } from "@/config/content";
import { brand, whatsappHref } from "@/config/brand";
import { ButtonLink } from "@/components/ui/Button";
import { Icon, WhatsAppGlyph } from "@/components/ui/Icon";
import { ThankYouReference, ThankYouTracker } from "@/components/forms/ThankYouTracker";

export const metadata: Metadata = {
  title: "Thank you",
  description: "Your enquiry has been received.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/thank-you" },
};

export default function ThankYouPage() {
  return (
    <section aria-labelledby="page-heading" className="bg-[linear-gradient(180deg,var(--bg)_0%,var(--bg-2)_100%)]">
      <div className="px-3 py-6 sm:px-4 md:py-10">
        <div className="band mx-auto max-w-6xl rounded-[var(--radius-lg)] px-5 py-14 text-center md:px-12 md:py-20">
          <span className="mx-auto inline-flex size-16 items-center justify-center rounded-full bg-accent text-on-accent">
            <Icon name="check" size={30} strokeWidth={2.25} />
          </span>
          <h1 id="page-heading" className="text-display mt-8">
            {thankYou.headline}
          </h1>
          <p className="text-lead mx-auto mt-6 max-w-xl">{thankYou.body}</p>
          <ThankYouReference />
          <div className="mx-auto mt-10 max-w-2xl rounded-[var(--radius-md)] border border-line paper p-6 text-left md:p-8">
            <p className="flex items-start gap-3 text-ink">
              <Icon name="clock" size={20} className="mt-0.5 shrink-0 text-primary" />
              <span>
                <strong className="font-semibold">We&apos;ll respond {brand.responseCommitment}</strong> during business
                hours: {brand.hours.label}. If you wrote to us outside these hours, the response window starts when we
                reopen.
              </span>
            </p>
          </div>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
            <ButtonLink href="/" size="lg" variant="secondary" icon="arrow-left" iconPosition="start">
              Back to Home
            </ButtonLink>
            <ButtonLink href="/services" size="lg" variant="secondary">
              Explore Our Services
            </ButtonLink>
            <a
              href={whatsappHref("Hi Prixa Media, I just sent an enquiry through your website.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-accent px-7 font-semibold text-on-accent hover:bg-accent-hover"
            >
              <WhatsAppGlyph size={20} /> Contact on WhatsApp
            </a>
          </div>
        </div>
      </div>
      <ThankYouTracker />
    </section>
  );
}
