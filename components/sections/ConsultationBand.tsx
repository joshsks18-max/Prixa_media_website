import { ButtonLink } from "@/components/ui/Button";
import { WhatsAppGlyph } from "@/components/ui/Icon";
import { whatsappHref } from "@/config/brand";
import { finalCta } from "@/config/content";

/**
 * Royal-blue conversion band (homepage final CTA, reused at the end of other pages).
 * Abstract depth comes from layered SVG planes, not photography.
 */
export function ConsultationBand({
  headline = finalCta.headline,
  body = finalCta.body,
  headingId = "cta-heading",
}: {
  headline?: string;
  body?: string;
  headingId?: string;
}) {
  return (
    <section aria-labelledby={headingId} className="px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="relative isolate overflow-hidden rounded-[var(--radius-lg)] bg-[#2453E6] text-white dark:bg-[#1b3ab8]">
        <BandArt />
        <div className="container-x relative py-20 md:py-28">
          <div className="max-w-3xl">
            <h2 id={headingId} className="text-display text-white">
              {headline}
            </h2>
            <p className="mt-6 max-w-xl text-lg text-white/85 md:text-xl">{body}</p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/enquiry" variant="inverse" size="lg" icon="arrow-right">
                {finalCta.primary}
              </ButtonLink>
              <a
                href={whatsappHref()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-white/45 px-7 font-semibold text-white transition-colors hover:border-white hover:bg-white/10"
              >
                <WhatsAppGlyph size={20} />
                {finalCta.secondary}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BandArt() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute -right-24 top-1/2 h-[140%] -translate-y-1/2 opacity-90 max-md:opacity-40"
      viewBox="0 0 600 600"
      fill="none"
    >
      <defs>
        <linearGradient id="band-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#A5C7FF" stopOpacity=".55" />
          <stop offset="1" stopColor="#A5C7FF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="band-b" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".35" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="translate(300 300)">
        {[0, 1, 2, 3, 4].map((i) => (
          <polygon
            key={i}
            points={Array.from({ length: 6 })
              .map((_, k) => {
                const a = (Math.PI / 3) * k + i * 0.18;
                const r = 70 + i * 52;
                return `${Math.cos(a) * r},${Math.sin(a) * r * 0.86}`;
              })
              .join(" ")}
            stroke="#ffffff"
            strokeOpacity={0.28 - i * 0.04}
          />
        ))}
        <polygon points="0,-120 104,-60 104,60 0,120 -104,60 -104,-60" fill="url(#band-a)" />
        <polygon points="0,-120 104,-60 0,0 -104,-60" fill="url(#band-b)" />
        <circle r="6" cx="180" cy="-150" fill="#ffffff" />
        <circle r="4" cx="-200" cy="140" fill="#A5C7FF" />
      </g>
    </svg>
  );
}
