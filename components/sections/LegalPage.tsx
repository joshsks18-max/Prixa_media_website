import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Icon } from "@/components/ui/Icon";

export interface LegalSection {
  heading: string;
  body: (string | string[])[];
}

export function LegalPage({
  title,
  path,
  updated,
  intro,
  sections,
}: {
  title: string;
  path: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <article aria-labelledby="page-heading">
      <header className="band">
        <div className="container-x py-12 md:py-20">
          <div className="mx-auto max-w-3xl">
            <Breadcrumbs items={[{ name: title, path }]} />
            <h1 id="page-heading" className="text-display mt-6">
              {title}
            </h1>
            <p className="mt-4 text-sm text-ink-2">Last updated: {updated}</p>
            <p className="text-lead mt-6">{intro}</p>
          </div>
        </div>
      </header>
      <div className="container-x py-12 md:py-16">
        <div className="mx-auto max-w-3xl">
          <p role="note" className="paper flex gap-3 rounded-[var(--radius-md)] p-5 text-sm">
            <Icon name="info" size={18} className="mt-0.5 shrink-0 text-warning" />
            Draft prepared for owner and legal review before launch. It describes how this website actually works, but
            it has not been verified by a lawyer.
          </p>
          <div className="mt-10 space-y-8">
            {sections.map((s, i) => (
              <section key={s.heading} aria-label={s.heading} className={`prose-prixa ${sectionTone(i, sections.length)}`}>
                <h2 className="!mt-0">{s.heading}</h2>
                {s.body.map((b, k) =>
                  Array.isArray(b) ? (
                    <ul key={k}>
                      {b.map((li) => (
                        <li key={li}>{li}</li>
                      ))}
                    </ul>
                  ) : (
                    <p key={k}>{b}</p>
                  ),
                )}
              </section>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

/** Every third section sits on tangerine and the last one on cream, so long legal text keeps the 60-30-10 balance. */
function sectionTone(i: number, total: number) {
  const panel = "-mx-3 !max-w-none rounded-[var(--radius-md)] p-6 md:-mx-8 md:p-8";
  if (i === total - 1) return `paper ${panel}`;
  return i % 3 === 1 ? `band ${panel}` : "";
}
