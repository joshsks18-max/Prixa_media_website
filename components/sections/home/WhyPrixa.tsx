import { whyPrixa } from "@/config/content";
import { Reveal } from "@/components/ui/Reveal";

export function WhyPrixa() {
  return (
    <section aria-labelledby="why-heading" className="band section-y">
      <div className="container-x grid-cols-site gap-y-12">
        <div className="col-span-4 md:col-span-8 lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <h2 id="why-heading" className="text-h2">
              {whyPrixa.headline}
            </h2>
            <p className="text-lead mt-5">{whyPrixa.intro}</p>
          </div>
        </div>
        <ul className="col-span-4 grid gap-x-8 sm:grid-cols-2 md:col-span-8 lg:col-span-6 lg:col-start-7">
          {whyPrixa.points.map((p, i) => (
            <li key={p.title} className="border-t border-line py-7">
              <Reveal delay={(i % 2) * 80}>
                <span aria-hidden="true" className="mb-4 block size-2.5 rotate-45 bg-accent" />
                <h3 className="font-display text-lg font-bold text-ink">{p.title}</h3>
                <p className="mt-2 text-ink-2">{p.body}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
