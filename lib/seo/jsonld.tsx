import { brand, activeSocialLinks } from "@/config/brand";
import type { FaqItem, Service } from "@/config/services";

/**
 * Structured data built only from verified business facts in config/brand.ts.
 * No street address, ratings or reviews are ever emitted.
 */

export function JsonLd({ data }: { data: object | object[] }) {
  // JSON.stringify output is escaped for "<" to prevent breaking out of the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

const orgId = `${brand.siteUrl}/#organization`;

export function organizationJsonLd() {
  const sameAs = activeSocialLinks().map((s) => s.url);
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": orgId,
    name: brand.name,
    alternateName: brand.alternateNames,
    slogan: brand.tagline,
    description: brand.description,
    url: brand.siteUrl,
    telephone: brand.phone.e164,
    email: brand.email.address,
    areaServed: { "@type": "State", name: brand.location.region, containedInPlace: { "@type": "Country", name: brand.location.country } },
    address: {
      "@type": "PostalAddress",
      addressLocality: brand.location.city,
      addressRegion: brand.location.region,
      addressCountry: brand.location.countryCode,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "09:00",
        closes: "18:00",
      },
    ],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: brand.phone.e164,
      email: brand.email.address,
      contactType: "customer service",
      areaServed: "IN",
      availableLanguage: ["English"],
    },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${brand.siteUrl}/#website`,
    url: brand.siteUrl,
    name: brand.name,
    alternateName: brand.alternateNames,
    publisher: { "@id": orgId },
    inLanguage: "en-IN",
  };
}

export function serviceJsonLd(s: Service) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: s.name,
    serviceType: s.name,
    description: s.seo.description,
    url: `${brand.siteUrl}${s.href}`,
    provider: { "@id": orgId },
    areaServed: { "@type": "State", name: brand.location.region },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${s.name} services`,
      itemListElement: s.offerings.map((o) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: o.title, description: o.description },
      })),
    },
  };
}

export function faqJsonLd(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${brand.siteUrl}${it.path}`,
    })),
  };
}

export function articleJsonLd(a: {
  title: string;
  description: string;
  slug: string;
  image?: string | null;
  publishedAt: string;
  updatedAt: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    mainEntityOfPage: `${brand.siteUrl}/insights/${a.slug}`,
    ...(a.image ? { image: [a.image] } : {}),
    datePublished: a.publishedAt,
    dateModified: a.updatedAt,
    author: { "@id": orgId },
    publisher: { "@id": orgId },
  };
}
