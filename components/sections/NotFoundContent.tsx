import Link from "next/link";
import { services } from "@/config/services";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export function NotFoundContent() {
  return (
    <section aria-labelledby="nf-heading" className="container-x max-md:band py-14 md:py-16">
      <div className="band rounded-[var(--radius-lg)] max-md:rounded-none max-md:pb-8 md:p-16">
        <p className="font-display text-sm font-bold text-primary">Error 404</p>
        <h1 id="nf-heading" className="text-display mt-4 max-w-2xl">
          We couldn&apos;t decode that page.
        </h1>
        <p className="text-lead mt-6 max-w-2xl">The page may have moved, or the link may be mistyped. Try one of these instead.</p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/" size="lg">
            Go to the homepage
          </ButtonLink>
          <ButtonLink href="/enquiry" size="lg" variant="secondary">
            Book a Free Consultation
          </ButtonLink>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {services.map((s) => (
          <li key={s.slug}>
            <Link
              href={s.href}
              className="group paper flex min-h-16 items-center md:min-h-24 justify-between gap-3 rounded-[var(--radius-md)] px-4 py-4 font-semibold sm:px-5 text-ink hover:text-primary"
            >
              {s.name}
              <Icon name="arrow-right" size={17} className="shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
