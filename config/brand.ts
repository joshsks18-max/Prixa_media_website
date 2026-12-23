/**
 * Centralised company information. Every component reads business facts from here.
 * Only verified facts supplied by the owner belong in this file.
 */
export const brand = {
  name: "Prixa Media",
  /** Other ways people type the name; search engines read these from the structured data. */
  alternateNames: ["PrixaMedia", "prixamedia.digital"],
  tagline: "We Decode. You Grow.",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "https://prixamedia.digital").replace(/\/$/, ""),
  domainLabel: "prixamedia.digital",
  description:
    "Prixa Media is a Chennai-based business growth agency combining creativity, marketing, technology and intelligent automation to help businesses move forward.",
  phone: {
    display: "+91 98437 57270",
    e164: "+919843757270",
    href: "tel:+919843757270",
  },
  whatsapp: {
    number: "919843757270",
    defaultMessage: "Hi Prixa Media, I'm interested in discussing growth solutions for my business.",
  },
  email: {
    address: "joshsks18@gmail.com",
    href: "mailto:joshsks18@gmail.com",
  },
  location: {
    city: "Chennai",
    region: "Tamil Nadu",
    country: "India",
    countryCode: "IN",
    serviceArea: "Tamil Nadu",
  },
  hours: {
    label: "Monday to Saturday, 9:00 AM to 6:00 PM IST",
    short: "Mon–Sat, 9 AM–6 PM IST",
    timezone: "Asia/Kolkata",
    /** 0 = Sunday … 6 = Saturday */
    days: [1, 2, 3, 4, 5, 6],
    open: { hour: 9, minute: 0 },
    close: { hour: 18, minute: 0 },
  },
  responseCommitment: "within one business hour",
  consultation: "Free 15-minute business consultation",
  /**
   * Official logo: NOT YET SUPPLIED.
   * When the owner supplies it, put the files in /public/logos and set `official` paths.
   * Until then the header and footer render a text wordmark placeholder.
   */
  logo: {
    official: null as null | { light: string; dark: string; width: number; height: number },
    placeholder: true,
  },
  /**
   * Social profiles. Leave empty until real URLs are supplied — empty entries are never rendered.
   */
  social: {
    instagram: "",
    linkedin: "",
    youtube: "",
    facebook: "",
    x: "",
  } as Record<string, string>,
} as const;

export function whatsappHref(message: string = brand.whatsapp.defaultMessage) {
  return `https://wa.me/${brand.whatsapp.number}?text=${encodeURIComponent(message)}`;
}

export const activeSocialLinks = () =>
  Object.entries(brand.social)
    .filter(([, url]) => typeof url === "string" && /^https:\/\//.test(url))
    .map(([network, url]) => ({ network, url }));
