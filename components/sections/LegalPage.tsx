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
    <article className="container-x py-12 md:py-20" aria-labelledby="page-heading">
      <div className="mx-auto max-w-3xl">
        <Breadcrumbs items={[{ name: title, path }]} />
        <h1 id="page-heading" className="text-display mt-6">
          {title}
        </h1>
        <p className="mt-4 text-sm text-ink-2">Last updated: {updated}</p>
        <p
          role="note"
          className="mt-6 flex gap-3 rounded-[var(--radius-sm)] border border-warning/50 bg-warning/5 p-4 text-sm text-ink"
        >
          <Icon name="info" size={18} className="mt-0.5 shrink-0 text-warning" />
          Draft prepared for owner and legal review before launch. It describes how this website actually works, but it
          has not been verified by a lawyer.
        </p>
        <p className="text-lead mt-8">{intro}</p>
        <div className="prose-prixa mt-10">
          {sections.map((s) => (
            <section key={s.heading} aria-label={s.heading}>
              <h2>{s.heading}</h2>
              {s.body.map((b, i) =>
                Array.isArray(b) ? (
                  <ul key={i}>
                    {b.map((li) => (
                      <li key={li}>{li}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={i}>{b}</p>
                ),
              )}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
