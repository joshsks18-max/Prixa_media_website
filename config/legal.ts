import { brand } from "./brand";
import type { LegalSection } from "@/components/sections/LegalPage";

/** Draft legal copy. FLAGGED FOR OWNER + LEGAL REVIEW before launch. Keep in sync with real functionality. */
export const legalUpdated = "11 December 2026";

export const privacySections: LegalSection[] = [
  {
    heading: "Who we are",
    body: [
      `${brand.name} is a business growth agency based in ${brand.location.city}, ${brand.location.region}, ${brand.location.country}. For any privacy question or request, contact us at ${brand.email.address} or ${brand.phone.display}.`,
    ],
  },
  {
    heading: "Information we collect",
    body: [
      "When you send an enquiry (through the enquiry form or the website assistant), we collect:",
      [
        "Your name, business name, phone number and email address",
        "The services you are interested in and the business challenges you describe",
        "Your contact preferences and the exact consent wording you agreed to, with the date and time",
        "How you found us: campaign (UTM) parameters, the referring website and the first page you visited",
        "Technical information used to prevent spam and abuse: a one-way hash of your IP address and your browser's user agent",
      ],
      "If you accept analytics cookies, Google Analytics and Meta Pixel collect usage information such as pages viewed and buttons clicked. We never send your name, phone number, email address or the text of your enquiry to these services.",
    ],
  },
  {
    heading: "How we use your information",
    body: [
      [
        "To respond to your enquiry and arrange your free consultation",
        "To prepare proposals and deliver services you ask for",
        "To send an automatic confirmation that we received your enquiry",
        "To send follow-up emails or WhatsApp messages, only if you opted in, with a way to stop at any time",
        "To understand which marketing channels bring enquiries (in aggregate)",
        "To keep the website secure and prevent spam",
      ],
      "We do not sell your personal information.",
    ],
  },
  {
    heading: "AI assistant",
    body: [
      "When it is switched on, the website assistant (Prixa AI) is powered by Google's Gemini models (or, if we change provider, by Groq or Anthropic). Messages you type are sent to that service to generate replies. We use Google's free Gemini service, under which Google may use the messages and replies to improve its products, and people at Google may review them. Please do not share passwords, bank details or confidential customer information in the chat.",
      "We do not store chat transcripts in our CRM. We store only usage counts needed to limit cost and abuse. If you choose to request a callback from the assistant, the contact details you type into the callback form and a short summary of your needs are saved as an enquiry, only after you give consent.",
      "When the assistant is switched off or has reached its daily limit, the website shows a guided service finder instead. It is not an AI and does not send your answers anywhere.",
    ],
  },
  {
    heading: "Service providers",
    body: [
      "We use trusted providers to run this website and our communications. They process data on our behalf:",
      [
        "Supabase — database and secure login for our private CRM",
        "Our website hosting provider — serves this website",
        "Resend — sends confirmation and follow-up emails (when enabled)",
        "Meta (WhatsApp Business Platform) — sends WhatsApp messages (when enabled and only with your consent)",
        "Google (Gemini API) — powers the AI assistant (when enabled); Groq or Anthropic may be used instead",
        "Google Analytics and Meta Pixel — website analytics, only after you accept analytics cookies",
        "Cloudflare Turnstile — spam protection on forms (when enabled)",
      ],
      "Some of these providers may process data outside India.",
    ],
  },
  {
    heading: "How long we keep information",
    body: [
      "We keep enquiry and CRM records for as long as needed to respond to you and manage our working relationship, and for no longer than 24 months after our last contact unless a longer period is required by law. You can ask us to delete your information sooner. (Owner to confirm this retention period.)",
    ],
  },
  {
    heading: "Your choices and rights",
    body: [
      [
        "Ask for a copy of the information we hold about you",
        "Ask us to correct or delete your information",
        "Withdraw consent for marketing emails (use the unsubscribe link) or WhatsApp messages (reply STOP)",
        "Withdraw analytics consent by clearing this site's data in your browser",
      ],
      `To make a request, email ${brand.email.address} with the subject "Privacy request". We will respond within a reasonable time. We aim to handle personal data in line with India's Digital Personal Data Protection Act, 2023.`,
    ],
  },
  {
    heading: "Security",
    body: [
      "Enquiries are stored in a database protected by access controls so that only the authorised owner account can read them. Connections to this website are encrypted. No method of storage or transmission is completely secure, but we take reasonable steps to protect your information.",
    ],
  },
  {
    heading: "Changes to this policy",
    body: ["We will update this page if our practices change, and change the date at the top."],
  },
];

export const termsSections: LegalSection[] = [
  {
    heading: "About these terms",
    body: [
      `These terms apply to your use of ${brand.domainLabel}, operated by ${brand.name}, ${brand.location.city}, ${brand.location.region}, ${brand.location.country}. By using the website you agree to them.`,
    ],
  },
  {
    heading: "Information on this website",
    body: [
      "The content on this website is general information about our services. It is not professional, legal or financial advice for your specific situation.",
      "We do not guarantee specific results such as revenue, leads, search rankings or advertising returns. Outcomes depend on many factors outside our control.",
    ],
  },
  {
    heading: "Pricing and proposals",
    body: [
      "We do not publish fixed prices. After a free consultation we may send a written proposal with scope, timeline and a custom quotation. Any engagement is governed by that proposal or a separate agreement, which takes priority over these terms.",
    ],
  },
  {
    heading: "Free consultation",
    body: [
      "The free 15-minute consultation is an introductory conversation with no obligation to buy. We may decline enquiries that fall outside the services we provide.",
    ],
  },
  {
    heading: "AI assistant",
    body: [
      "When enabled, the website assistant is an AI system. Its replies may be incomplete or wrong and are not a quotation, commitment or professional advice. Confirm anything important with our team.",
    ],
  },
  {
    heading: "Acceptable use",
    body: [
      [
        "Do not submit false, abusive or unlawful content",
        "Do not attempt to access the private admin area or interfere with the website's security",
        "Do not use automated tools to send enquiries or scrape the website",
      ],
    ],
  },
  {
    heading: "Intellectual property",
    body: [
      `The website design, text and graphics belong to ${brand.name} unless stated otherwise. You may not copy or reuse them without permission.`,
    ],
  },
  {
    heading: "Third-party links",
    body: ["Links to other websites (such as WhatsApp) are provided for convenience. We are not responsible for their content or practices."],
  },
  {
    heading: "Liability",
    body: [
      "To the extent permitted by law, we are not liable for indirect or consequential losses arising from use of this website. Nothing in these terms limits liability that cannot be limited by law.",
    ],
  },
  {
    heading: "Governing law",
    body: ["These terms are governed by the laws of India. Courts in Chennai, Tamil Nadu have jurisdiction. (Owner to confirm with legal advice.)"],
  },
  {
    heading: "Contact",
    body: [`Questions about these terms: ${brand.email.address} or ${brand.phone.display}.`],
  },
];
