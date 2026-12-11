import { homeFaqs } from "./faq";
import { services, type ServiceSlug } from "./services";

/**
 * Script for the guided (non-AI) website assistant.
 *
 * Every word the guide says lives here, so the copy can be reviewed in one place. The guide never
 * quotes prices, never promises results and only recommends services that exist in config/services.ts.
 * When the AI chatbot is switched on (ENABLE_AI_CHATBOT), components/chatbot/ChatWidget.tsx shows the
 * AI chat instead and this script is not used.
 */

export type GuideOption = {
  id: string;
  label: string;
  /** How strongly this answer points to each service. Higher means a better fit. */
  weights?: Partial<Record<ServiceSlug, number>>;
};

export type GuideQuestion = {
  id: "businessType" | "challenge" | "goal";
  prompt: string;
  /** Short label used in the summary we share with the team. */
  summaryLabel: string;
  options: GuideOption[];
};

export type GuideAnswers = Partial<Record<GuideQuestion["id"], string>>;

const ALL: Partial<Record<ServiceSlug, number>> = {
  "personal-branding": 2,
  "digital-marketing": 2,
  "web-development": 2,
  "business-automation": 2,
};

export const guideIntro = {
  greeting:
    "Hi, welcome to Prixa Media. I'm a guided assistant with a few quick questions, not an AI. Answer three of them and I'll point you to the service that fits best.",
  startOptions: [
    { id: "recommend", label: "Help me find the right service" },
    { id: "faq", label: "I have a quick question" },
    { id: "person", label: "I'd like to talk to a person" },
  ],
} as const;

export const guideQuestions: GuideQuestion[] = [
  {
    id: "businessType",
    prompt: "First, what kind of business do you run?",
    summaryLabel: "Business type",
    options: [
      { id: "local", label: "Shop, restaurant or local business", weights: { "digital-marketing": 1 } },
      { id: "health", label: "Doctor, clinic or healthcare", weights: { "personal-branding": 1 } },
      { id: "professional", label: "Lawyer, consultant or professional", weights: { "personal-branding": 1 } },
      { id: "creator", label: "Personal brand or creator", weights: { "personal-branding": 1 } },
      { id: "startup", label: "Startup", weights: { "web-development": 1 } },
      { id: "company", label: "Established company", weights: { "business-automation": 1 } },
      { id: "other", label: "Something else" },
    ],
  },
  {
    id: "challenge",
    prompt: "What is your biggest challenge right now?",
    summaryLabel: "Main challenge",
    options: [
      {
        id: "visibility",
        label: "Not enough people know about my business",
        weights: { "personal-branding": 3, "digital-marketing": 1 },
      },
      { id: "enquiries", label: "My marketing is not bringing enough enquiries", weights: { "digital-marketing": 3 } },
      { id: "website", label: "I have no website, or it is outdated", weights: { "web-development": 3 } },
      {
        id: "manual",
        label: "Too much manual work and missed follow-ups",
        weights: { "business-automation": 3 },
      },
      { id: "several", label: "Several of these", weights: ALL },
    ],
  },
  {
    id: "goal",
    prompt: "And what would you most like to achieve next?",
    summaryLabel: "Goal",
    options: [
      { id: "trust", label: "Be recognised and trusted in my field", weights: { "personal-branding": 2 } },
      {
        id: "customers",
        label: "Get more enquiries and customers",
        weights: { "digital-marketing": 2, "web-development": 1 },
      },
      { id: "online", label: "Have a website that works for my business", weights: { "web-development": 2 } },
      { id: "time", label: "Save time and respond to leads faster", weights: { "business-automation": 2 } },
      { id: "together", label: "Grow every part of the business together", weights: ALL },
    ],
  },
];

export const guideResult = {
  single: "Thanks. Based on your answers, this is where I'd start:",
  multiple: "Thanks. Based on your answers, these work well together:",
  all: "Thanks. It sounds like several areas need attention, so a complete growth plan that connects all four services makes sense:",
  /** Shown under every recommendation. No prices, no promised results. */
  note: "This is a starting point, not a quote. In a free 15-minute consultation our team looks at your business and suggests a plan with a custom quotation.",
  leadPrompt: "Would you like our team to call you back about this?",
};

/** Questions people can ask without going through the recommendation. Answers come from the site FAQ. */
const FAQ_QUESTIONS = [
  "How much do your services cost?",
  "What happens during the free consultation?",
  "How soon will I receive a response?",
  "Can I choose an individual service?",
  "Do you work with businesses outside Chennai?",
];

export const guideFaqs = FAQ_QUESTIONS.map((q) => {
  const item = homeFaqs.find((f) => f.q === q);
  if (!item) throw new Error(`chat-guide: FAQ "${q}" is missing from config/faq.ts`);
  return item;
});

export const guidePerson = {
  prompt: "Of course. You can reach our team directly, or leave your details and we'll call you back.",
};

export function findOption(questionId: GuideQuestion["id"], optionId: string | undefined) {
  if (!optionId) return undefined;
  return guideQuestions.find((q) => q.id === questionId)?.options.find((o) => o.id === optionId);
}

/**
 * Recommend services from the answers. Deterministic: same answers, same result.
 * Returns the best match first, at most two services, or all four when the visitor said
 * several things need attention.
 */
export function recommendServices(answers: GuideAnswers): ServiceSlug[] {
  const wantsAll = answers.challenge === "several" || answers.goal === "together";
  if (wantsAll) return services.map((s) => s.slug);

  const scores = new Map<ServiceSlug, number>(services.map((s) => [s.slug, 0]));
  for (const q of guideQuestions) {
    const weights = findOption(q.id, answers[q.id])?.weights ?? {};
    for (const [slug, w] of Object.entries(weights) as [ServiceSlug, number][]) {
      scores.set(slug, (scores.get(slug) ?? 0) + w);
    }
  }
  // Stable order: highest score first, ties keep the order of config/services.ts.
  const ranked = services
    .map((s, i) => ({ slug: s.slug, score: scores.get(s.slug) ?? 0, i }))
    .sort((a, b) => b.score - a.score || a.i - b.i);
  const [first, second] = ranked;
  if (first.score === 0) return services.map((s) => s.slug);
  // Include a second service only when the answers clearly point to it as well.
  return second && second.score >= 2 ? [first.slug, second.slug] : [first.slug];
}

/** Plain-text summary saved with the lead, so the team sees what the visitor chose. */
export function summariseAnswers(answers: GuideAnswers): string {
  const parts = guideQuestions
    .map((q) => {
      const opt = findOption(q.id, answers[q.id]);
      return opt ? `${q.summaryLabel}: ${opt.label}.` : null;
    })
    .filter(Boolean);
  return ["Sent from the website guide.", ...parts].join(" ");
}
