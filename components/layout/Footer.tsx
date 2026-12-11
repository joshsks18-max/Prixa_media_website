import Link from "next/link";
import { brand, whatsappHref, activeSocialLinks } from "@/config/brand";
import { footerNav, legalNav } from "@/config/navigation";
import { services } from "@/config/services";
import { Logo } from "./Logo";
import { Icon } from "@/components/ui/Icon";
import { CopyrightYear } from "./CopyrightYear";
import { TrackedLink } from "@/components/analytics/TrackedLink";

const socialLabels: Record<string, string> = {
  instagram: "Instagram",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  facebook: "Facebook",
  x: "X",
};

export function Footer() {
  const social = activeSocialLinks();
  return (
    <footer className="border-t border-line bg-bg-2 pb-28 pt-16 lg:pb-12" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>
      <div className="container-x">
        <div className="grid-cols-site gap-y-12">
          <div className="col-span-4 md:col-span-8 lg:col-span-4">
            <Logo />
            <p className="mt-4 font-display text-lg font-bold text-ink">{brand.tagline}</p>
            <p className="mt-3 max-w-sm text-[0.9375rem] text-ink-2">{brand.description}</p>
            {social.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-3" aria-label="Social media">
                {social.map(({ network, url }) => (
                  <li key={network}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer me"
                      className="inline-flex min-h-8 items-center text-sm font-medium text-ink-2 underline-offset-4 hover:text-primary hover:underline"
                    >
                      {socialLabels[network] ?? network}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <nav className="col-span-2 md:col-span-2 lg:col-span-2" aria-label="Footer">
            <h3 className="text-sm font-semibold text-ink">Company</h3>
            <ul className="mt-3 space-y-0.5">
              {footerNav.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-9 items-center text-[0.9375rem] text-ink-2 hover:text-primary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="col-span-2 md:col-span-3 lg:col-span-3" aria-label="Services">
            <h3 className="text-sm font-semibold text-ink">Services</h3>
            <ul className="mt-3 space-y-0.5">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link href={s.href} className="inline-flex min-h-9 items-center text-[0.9375rem] text-ink-2 hover:text-primary">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-4 md:col-span-3 lg:col-span-3">
            <h3 className="text-sm font-semibold text-ink">Contact</h3>
            <ul className="mt-4 space-y-3 text-[0.9375rem] text-ink-2">
              <li>
                <TrackedLink event="phone_click" location="footer" href={brand.phone.href} className="inline-flex items-center gap-2.5 hover:text-primary">
                  <Icon name="phone" size={17} /> {brand.phone.display}
                </TrackedLink>
              </li>
              <li>
                <TrackedLink
                  event="whatsapp_click"
                  location="footer"
                  href={whatsappHref()}
                  external
                  className="inline-flex items-center gap-2.5 hover:text-primary"
                >
                  <Icon name="chat" size={17} /> WhatsApp us
                </TrackedLink>
              </li>
              <li>
                <TrackedLink event="email_click" location="footer" href={brand.email.href} className="inline-flex items-center gap-2.5 break-all hover:text-primary">
                  <Icon name="mail" size={17} /> {brand.email.address}
                </TrackedLink>
              </li>
              <li className="flex items-start gap-2.5">
                <Icon name="map-pin" size={17} className="mt-1 shrink-0" /> {brand.location.city}, {brand.location.region}, {brand.location.country}
              </li>
              <li className="flex items-start gap-2.5">
                <Icon name="clock" size={17} className="mt-1 shrink-0" /> {brand.hours.label}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-line pt-6 text-sm text-ink-2 md:flex-row md:items-center md:justify-between">
          <p>
            © <CopyrightYear /> {brand.name}. All rights reserved.
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {legalNav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-8 items-center hover:text-primary">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
