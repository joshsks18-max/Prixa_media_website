import { services } from "@/config/services";
import { HeroCopy } from "./HeroCopy";

/**
 * Editorial hero: big centred message, with all 40 offerings streaming past in three tilted
 * ribbons. Pure CSS (no JavaScript animation), so it costs almost nothing on phones.
 */
export function MarqueeHero() {
  const all = services.flatMap((s) => s.offerings.map((o) => ({ title: o.title, service: s.slug })));
  const rows = [all.slice(0, 14), all.slice(14, 27), all.slice(27)];
  const styles = [
    "border-line bg-surface text-ink",
    "border-transparent bg-[#ff7a00] text-[#1a0d00]",
    "border-transparent bg-primary text-on-primary",
  ];
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--bg)_0%,var(--bg-2)_100%)]" />
      <div className="flex flex-col lg:min-h-[calc(100svh-76px)]">
        <div className="container-x pb-12 pt-12 md:pt-16 lg:flex-1 lg:pb-14">
          <HeroCopy align="center" />
        </div>
        <div aria-hidden="true" className="relative -mx-8 mb-10 -rotate-[3deg] space-y-3 md:mb-14 md:space-y-4">
          {rows.map((row, r) => (
            <div key={r} className="mq-row flex w-max gap-3 md:gap-4" style={{ animationDuration: `${60 + r * 14}s`, animationDirection: r === 1 ? "reverse" : "normal" }}>
              {[...row, ...row].map((o, i) => (
                <span
                  key={i}
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-5 py-2.5 text-[0.95rem] font-semibold md:px-6 md:py-3 md:text-lg ${styles[r]}`}
                >
                  <span className={`size-1.5 rounded-full ${r === 0 ? "bg-[#ff7a00]" : "bg-current opacity-60"}`} />
                  {o.title}
                </span>
              ))}
            </div>
          ))}
        </div>
        <p className="sr-only">We offer 40 services across Personal Branding, Digital Marketing, Web Development and Business Automation.</p>
      </div>
      <style>{`
        .mq-row { animation-name: mq; animation-timing-function: linear; animation-iteration-count: infinite; }
        @keyframes mq { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @media (prefers-reduced-motion: reduce) { .mq-row { animation: none; } }
      `}</style>
    </section>
  );
}
