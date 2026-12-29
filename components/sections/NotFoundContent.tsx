import Link from "next/link";
import { services } from "@/config/services";
import { ButtonLink } from "@/components/ui/Button";

export function NotFoundContent() {
  return (
    <section aria-labelledby="nf-heading" className="container-x py-24 md:py-36">
      <div className="max-w-2xl">
        <p className="font-display text-sm font-bold text-primary">Error 404</p>
        <h1 id="nf-heading" className="text-display mt-4">
          We couldn&apos;t decode that page.
        </h1>
        <p className="text-lead mt-6">The page may have moved, or the link may be mistyped. Try one of these instead.</p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/" size="lg">
            Go to the homepage
          </ButtonLink>
          <ButtonLink href="/enquiry" size="lg" variant="secondary">
            Book a Free Consultation
          </ButtonLink>
        </div>
        <ul className="mt-12 grid gap-2 sm:grid-cols-2">
          {services.map((s) => (
            <li key={s.slug}>
              <Link href={s.href} className="font-medium text-ink-2 hover:text-primary">
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
