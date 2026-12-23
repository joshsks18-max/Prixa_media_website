import { hero } from "@/config/content";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { HeroVisual } from "@/components/three/HeroVisual";

export function Hero({ enable3d }: { enable3d: boolean }) {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--bg)_0%,var(--bg-2)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-60 [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_70%_60%_at_70%_40%,#000_10%,transparent_75%)]"
      />
      <div className="container-x grid-cols-site items-center gap-y-10 pb-16 pt-10 md:pt-16 lg:min-h-[calc(100svh-76px)] lg:pb-20">
        <div className="col-span-4 md:col-span-8 lg:col-span-6">
          <p className="text-eyebrow">{hero.eyebrow}</p>
          <h1 id="hero-heading" className="text-hero mt-6">
            <span className="block">{hero.headlineLead}</span>{" "}
            <span className="block text-primary">{hero.headlineAccent}</span>
          </h1>
          <p className="text-lead mt-7 max-w-[34rem]">{hero.body}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ButtonLink href="/enquiry" size="lg" icon="arrow-right">
              {hero.primaryCta}
            </ButtonLink>
            <ButtonLink href="/services" size="lg" variant="secondary">
              {hero.secondaryCta}
            </ButtonLink>
          </div>
          <p className="mt-4 text-sm text-ink-2">{hero.microcopy}</p>
          <p className="mt-10 inline-flex items-center gap-2 border-t border-line pt-5 text-sm font-medium text-ink-2">
            <Icon name="map-pin" size={16} className="text-primary" />
            {hero.location}
          </p>
        </div>
        <div className="col-span-4 md:col-span-8 lg:col-span-6">
          <HeroVisual enable3d={enable3d} />
        </div>
      </div>
    </section>
  );
}
