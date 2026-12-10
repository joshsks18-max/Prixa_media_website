import { brand } from "./brand";
import type { FaqItem } from "./services";

export const homeFaqs: FaqItem[] = [
  {
    q: "What does Prixa Media do?",
    a: "Prixa Media is a business growth agency. We help businesses grow through four connected services: personal branding, digital marketing, web development and business automation. We start by understanding what is holding your business back, then recommend the right mix of solutions.",
  },
  {
    q: "Who can work with Prixa Media?",
    a: "Business owners, entrepreneurs, startups, small and medium-sized businesses, doctors and healthcare professionals, lawyers and consultants, personal brands, creators and established companies looking to modernise.",
  },
  {
    q: "Can I choose an individual service?",
    a: "Yes. You can work with us on a single service, such as a new website or an ad campaign. We will also point out if another area is limiting your results, so you can decide what makes sense.",
  },
  {
    q: "Do you provide complete business growth solutions?",
    a: "Yes. Many clients benefit from combining services, for example a stronger brand, targeted marketing, a website that converts and automated follow-up. We plan these as one connected strategy.",
  },
  {
    q: "How much do your services cost?",
    a: "Every business is different, so we do not sell fixed packages. After a free consultation to understand your requirements, we prepare a tailored proposal with a custom quotation.",
  },
  {
    q: "What happens during the free consultation?",
    a: "It is a free 15-minute call. We ask about your business, your customers and the challenges you are facing, and suggest sensible next steps. There is no obligation to buy anything.",
  },
  {
    q: "Do you work with businesses outside Chennai?",
    a: "Yes. We are based in Chennai and work with businesses across Tamil Nadu. Most of our work can be done remotely, with in-person shoots or meetings arranged where needed.",
  },
  {
    q: "How soon will I receive a response?",
    a: `We respond to enquiries ${brand.responseCommitment} during business hours: ${brand.hours.label}. If you contact us outside these hours, the response window starts when business hours resume.`,
  },
  {
    q: "How do I get started?",
    a: "Fill in the enquiry form with a few details about your business, or message us on WhatsApp. We will contact you to schedule your free consultation.",
  },
];

export const servicesOverviewFaqs: FaqItem[] = [
  homeFaqs[2],
  homeFaqs[3],
  homeFaqs[4],
  {
    q: "How do the four services work together?",
    a: "Branding makes people recognise and trust you, marketing brings the right people to you, your website turns their interest into action, and automation makes sure every enquiry is captured and followed up. Improving one area often makes the others more effective.",
  },
  homeFaqs[7],
];
