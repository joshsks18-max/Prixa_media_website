import { hero } from "@/config/content";
import { ButtonLink } from "@/components/ui/Button";

/** Shared hero copy for the hero-lab concepts, so every option is judged on visuals, not words. */
export function HeroCopy({
  align = "left",
  tone = "site",
  headline,
}: {
  align?: "left" | "center";
  /** "dark" forces light text for concepts that always sit on a dark navy stage. */
  tone?: "site" | "dark";
  headline?: React.ReactNode;
}) {
  const center = align === "center";
  const dark = tone === "dark";
  return (
    <div className={center ? "mx-auto flex max-w-[56rem] flex-col items-center text-center" : ""}>
      <p className={`text-eyebrow ${dark ? "!text-[#ffa64d]" : ""}`}>{hero.eyebrow}</p>
      {headline ?? (
        <h1 id="hero-heading" className={`text-hero mt-6 ${dark ? "text-white" : ""}`}>
          <span className="block">{hero.headlineLead}</span>
          <span className={`block ${dark ? "text-[#ff8a1f]" : "text-primary"}`}>{hero.headlineAccent}</span>
        </h1>
      )}
      <p className={`text-lead mt-7 max-w-[34rem] ${dark ? "!text-[#b7c3d9]" : ""}`}>{hero.body}</p>
      <div className={`mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap ${center ? "justify-center" : ""}`}>
        {dark ? (
          <>
            <a
              href="/enquiry"
              className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-[#ff7a00] px-7 text-base font-semibold text-[#0a1120] shadow-[0_12px_40px_-12px_rgba(255,122,0,0.7)] transition hover:bg-[#ff8a1f]"
            >
              {hero.primaryCta}
              <span aria-hidden="true">→</span>
            </a>
            <a
              href="/services"
              className="inline-flex min-h-13 items-center justify-center rounded-full border border-white/20 px-7 text-base font-semibold text-white transition hover:border-white/50"
            >
              {hero.secondaryCta}
            </a>
          </>
        ) : (
          <>
            <ButtonLink href="/enquiry" size="lg" icon="arrow-right">
              {hero.primaryCta}
            </ButtonLink>
            <ButtonLink href="/services" size="lg" variant="secondary">
              {hero.secondaryCta}
            </ButtonLink>
          </>
        )}
      </div>
      <p className={`mt-4 text-sm ${dark ? "text-[#8b98b0]" : "text-ink-2"}`}>{hero.microcopy}</p>
    </div>
  );
}
