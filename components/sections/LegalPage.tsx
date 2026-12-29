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
  tangerine,
}: {
  title: string;
  path: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
  /** Indexes of the sections on tangerine, picked per page for the 60-30-10 balance. The last section is cream. */
  tangerine: number[];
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
      <div className="container-x pt-10 md:pt-14">
        <p role="note" className="paper mx-auto flex max-w-3xl gap-3 rounded-[var(--radius-md)] p-5 text-sm">
          <Icon name="info" size={18} className="mt-0.5 shrink-0 text-warning" />
          Draft prepared for owner and legal review before launch. It describes how this website actually works, but it
          has not been verified by a lawyer.
        </p>
      </div>
      {sections.map((s, i) => (
        <section key={s.heading} aria-label={s.heading} className={i === sections.length - 1 ? "paper" : tangerine.includes(i) ? "band" : ""}>
          <div className="container-x py-8 md:py-10">
            <div className="prose-prixa mx-auto max-w-3xl">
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
            </div>
          </div>
        </section>
      ))}
    </article>
  );
}
