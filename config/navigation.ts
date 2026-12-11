import { services } from "./services";

export const primaryNav = [
  { label: "Home", href: "/" },
  {
    label: "Services",
    href: "/services",
    children: services.map((s) => ({ label: s.name, href: s.href, description: s.summary })),
  },
  { label: "About Us", href: "/about" },
  { label: "Insights", href: "/insights" },
  { label: "Enquiry", href: "/enquiry" },
] as const;

export const footerNav = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "About Us", href: "/about" },
  { label: "Insights", href: "/insights" },
  { label: "Enquiry", href: "/enquiry" },
];

export const legalNav = [
  { label: "Privacy policy", href: "/privacy-policy" },
  { label: "Terms and conditions", href: "/terms" },
];

export const consultationCta = {
  label: "Book a Free Consultation",
  /** Shorter wording for the mobile bottom bar, so the button never cuts off mid-word on small phones. */
  shortLabel: "Free Consultation",
  tinyLabel: "Enquire Now",
  href: "/enquiry",
} as const;
