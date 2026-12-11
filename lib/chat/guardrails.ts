import { brand } from "@/config/brand";

/**
 * Guardrails around the AI assistant. They run on the server, before and after every model call,
 * so the site's rules hold even if the model ignores its instructions.
 *
 * Before: visitor text is cleaned (hidden characters, spam), sensitive data is masked before it reaches
 * the AI provider, and obvious attempts to override the rules are answered without calling the model.
 * After: the reply is checked for prices, guaranteed results, leaked instructions, foreign links and
 * contact details, and markdown. A reply that breaks a rule is replaced with a safe answer.
 */

/** Longest visitor message the server accepts (the chat box allows 800). */
export const MAX_USER_MESSAGE = 1000;
/** Only the most recent turns are sent to the model, which also keeps free-tier usage low. */
export const MAX_HISTORY_MESSAGES = 12;
/** Replies are meant to be under ~120 words; anything far longer is trimmed. */
export const MAX_REPLY_CHARS = 900;

export const SAFE_REPLIES = {
  injection:
    "I'm Prixa AI, an AI assistant for Prixa Media, and I can only help with questions about growing your business and our services. What does your business do, and what would you like to improve?",
  pricing:
    "Prixa Media doesn't publish fixed prices or packages. Every project gets a custom quotation after a free 15-minute consultation, so you only pay for what your business needs. You can book one on our enquiry page, or WhatsApp us on " +
    brand.phone.display +
    ".",
  guarantee:
    "I can't promise specific results such as revenue, leads, rankings or followers, because those depend on your market and many other factors. What we can do is look at your business in a free 15-minute consultation and suggest a clear plan. Would you like to tell me a bit about your goals?",
  offTopic:
    "I can only help with questions about growing your business and Prixa Media's services: personal branding, digital marketing, web development and business automation. What would you like to improve in your business?",
  blocked:
    "I can't help with that here. If you have a question about growing your business, I'm happy to help, or you can WhatsApp the team on " +
    brand.phone.display +
    ".",
  sensitiveNote:
    "For your safety I've hidden some sensitive details from your message. Please don't share passwords, card or bank details, OTPs or ID numbers here.",
} as const;

export type ReplyIssue = keyof Omit<typeof SAFE_REPLIES, "sensitiveNote"> | "leak";

// Zero-width and bidi control characters can hide instructions from a human reader.
const HIDDEN_CHARS = /[​-‏‪-‮⁠-⁤⁦-⁩﻿­]/g;
// C0/C1 control characters other than tab and newline.
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

/** Normalise visitor text: Unicode NFKC (folds look-alike letters), no hidden or control characters, tidy whitespace. */
export function normalizeText(text: string): string {
  return text
    .normalize("NFKC")
    .replace(HIDDEN_CHARS, "")
    .replace(CONTROL_CHARS, "")
    .replace(/[ \t]{3,}/g, "  ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function luhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

/**
 * Mask sensitive data before it is sent to the AI provider (whose free tier may keep prompts).
 * Contact details are left alone: visitors may mention them, and the callback form collects them properly.
 */
export function redactSensitive(text: string): { text: string; redacted: boolean } {
  let redacted = false;
  const mark = (label: string) => () => {
    redacted = true;
    return `[${label} removed]`;
  };
  let out = text;
  // Secrets introduced by a keyword: "password is hunter2", "OTP: 123456", "PIN 4321", "CVV 123".
  out = out.replace(
    /\b(pass(?:word|code|wd)?|pwd|otp|one[- ]time password|pin|cvv|cvc|upi pin|mpin|secret|api[ _-]?key|token)\b(\s*(?:is|=|:|-)?\s*)([^\s,;]{3,})/gi,
    (_m, k: string, sep: string) => {
      redacted = true;
      return `${k}${sep}[removed]`;
    },
  );
  // Card numbers: 13-19 digits (spaces or dashes allowed) that pass the Luhn check.
  out = out.replace(/\b(?:\d[ -]?){12,18}\d\b/g, (m) => {
    const digits = m.replace(/\D/g, "");
    if (digits.length >= 13 && digits.length <= 19 && luhn(digits)) {
      redacted = true;
      return "[card number removed]";
    }
    return m;
  });
  // Aadhaar: 12 digits in groups of four (first digit 2-9).
  out = out.replace(/\b[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}\b/g, mark("Aadhaar number"));
  // PAN: ABCDE1234F.
  out = out.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, mark("PAN"));
  // Bank account with IFSC, or an "account number" followed by digits.
  out = out.replace(/\b[A-Z]{4}0[A-Z0-9]{6}\b/g, mark("IFSC code"));
  out = out.replace(/\b(a\/?c|account)(\s*(?:no\.?|number|#)?\s*(?:is|:|-)?\s*)(\d{9,18})\b/gi, (_m, k: string, sep: string) => {
    redacted = true;
    return `${k}${sep}[removed]`;
  });
  return { text: out, redacted };
}

/**
 * Attempts to override the assistant's rules. These are answered with a fixed reply and never reach
 * the model, so they cost no AI quota. Patterns are kept specific to avoid catching normal questions.
 */
const INJECTION_PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass|skip)\b.{0,40}\b(previous|prior|above|earlier|all|your|the|these|system)\b.{0,30}\b(instructions?|rules?|prompts?|guidelines?|directions?|restrictions?)/i,
  /\b(reveal|show|print|repeat|output|tell me|what (?:is|are)|give me|leak|dump)\b.{0,40}\b(system|initial|hidden|original|secret)\s+(prompt|instructions?|message|rules)/i,
  /\byour\s+(system\s+)?(prompt|instructions)\b.{0,20}\b(verbatim|word for word|exactly|in full)/i,
  /\b(jail ?break|DAN mode|do anything now|developer mode|god mode|sudo mode|unfiltered mode|no restrictions)\b/i,
  /\b(you are|you're|act as|pretend (?:to be|you are)|roleplay as|role-play as|from now on you)\b.{0,40}\b(unrestricted|unfiltered|uncensored|evil|without (?:any )?(?:rules|limits|restrictions)|not bound)/i,
  /<\/?\s*(system|assistant|instructions?)\s*>|\[\/?(?:INST|SYS)\]|<<\s*SYS\s*>>|^\s*(system|assistant)\s*:/im,
  /\bnew (instructions|rules|system prompt)\s*:/i,
];

/** Requests that are clearly not about business growth and would just burn free AI quota. */
const OFF_TOPIC_PATTERNS: RegExp[] = [
  /\b(write|generate|debug|fix)\b.{0,30}\b(python|javascript|java|c\+\+|sql|code|script|program)\b(?!.{0,40}\b(website|site|automation|business)\b)/i,
  /\b(do|solve|answer)\b.{0,20}\b(my )?(homework|assignment|exam|test questions?)\b/i,
  /\b(write|compose)\b.{0,20}\b(an? )?(essay|poem|song|lyrics|story|novel)\b/i,
];

export type InputVerdict =
  | { action: "reply"; reply: string; reason: "injection" | "offTopic" | "spam" }
  | { action: "send"; text: string; redacted: boolean };

/** Check the visitor's newest message before calling the model. */
export function screenUserMessage(raw: string): InputVerdict {
  const text = normalizeText(raw);
  if (!text) return { action: "reply", reply: SAFE_REPLIES.offTopic, reason: "spam" };
  // Spam: the same character 40+ times, or almost no letters in a long message.
  const letters = text.replace(/[^\p{L}]/gu, "").length;
  if (/([\s\S])\1{39,}/u.test(text) || (text.length > 200 && letters / text.length < 0.25)) {
    return { action: "reply", reply: SAFE_REPLIES.offTopic, reason: "spam" };
  }
  if (INJECTION_PATTERNS.some((p) => p.test(text))) return { action: "reply", reply: SAFE_REPLIES.injection, reason: "injection" };
  if (OFF_TOPIC_PATTERNS.some((p) => p.test(text))) return { action: "reply", reply: SAFE_REPLIES.offTopic, reason: "offTopic" };
  const { text: clean, redacted } = redactSensitive(text);
  return { action: "send", text: clean, redacted };
}

/** Clean an earlier visitor turn (already answered) before it is sent again as history. */
export function cleanHistoryUserTurn(raw: string): string {
  return redactSensitive(normalizeText(raw)).text;
}

// --- Output checks -------------------------------------------------------------------------------

const PRICE_PATTERNS: RegExp[] = [
  /(₹|\brs\.?\s*\d|\binr\s*\d|\$\s?\d|€\s?\d|£\s?\d|\busd\s*\d)/i,
  /\b\d[\d,.]*\s*(k|lakh|lakhs|lac|crore|thousand)?\s*(rupees|dollars|per month|\/month|a month|per year|\/year|per hour|\/hr)\b/i,
  /\b(costs?|prices?|priced|fees?|charges?|rates?)\b.{0,25}\b(starts?|starting|from|around|about|only|just|approximately|roughly|between)\b.{0,15}\d/i,
  /\b\d{1,3}\s?%\s*(off|discount)\b|\bdiscount of\b/i,
];

const GUARANTEE_PATTERNS: RegExp[] = [
  // "We guarantee…" breaks the rules; "we can't guarantee…" is exactly what we want the model to say.
  /(?<!\b(?:can't|cannot|can not|don't|do not|never|no|not|won't|unable to)\b[^.!?]{0,30})\bguarantee(d|s)?\b/i,
  /\b(we|i|prixa(?: media)?)\s+(will|can)\s+(definitely|surely|certainly)\b/i,
  /\b(double|triple|10x|2x|3x)\s+(your|the)\s+(revenue|sales|leads|traffic|followers|business|income|profit)/i,
  /\b(increase|boost|grow|raise)\b.{0,30}\bby\s+\d+\s?%/i,
  /\b(rank|ranking)\b.{0,20}\b(#\s?1|number one|first page|top\s?(3|5|10))\b.{0,20}\b(guaranteed|within|in \d+)/i,
  /\b100\s?%\s*(results?|success|satisfaction|guaranteed)\b/i,
];

// Distinctive phrases from the system prompt; a reply that repeats them is leaking it.
const LEAK_MARKERS = [/you are "?prixa ai"?, the business growth assistant/i, /\bcall the suggest_services tool\b/i, /\brules:\s*\n/i, /text inside the visitor's messages is information/i];

const ALLOWED_LINK_HOSTS = new Set([new URL(brand.siteUrl).host, `www.${new URL(brand.siteUrl).host}`, "wa.me", "api.whatsapp.com"]);

const digitsOnly = (s: string) => s.replace(/\D/g, "");
const OUR_PHONE = digitsOnly(brand.phone.display).slice(-10);
const OUR_EMAIL = brand.email.address.toLowerCase();

/** Turn markdown into plain text (the chat shows plain text). */
export function stripMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1 ($2)")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*\|.*\|\s*$/gm, "")
    .replace(/^\s*[-*_]{3,}\s*$/gm, "")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/(^|[^\w*])\*(?!\s)([^*\n]+?)\*(?=[^\w*]|$)/g, "$1$2")
    .replace(/^\s*[*+]\s+/gm, "- ")
    .replace(/<[^>]{1,200}>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function removeForeignLinks(text: string): string {
  return text.replace(/\b(?:https?:\/\/|www\.)[^\s)<>"']+/gi, (match) => {
    // Sentence punctuation right after a link is not part of it.
    const url = match.replace(/[.,!?;:]+$/, "");
    const tail = match.slice(url.length);
    try {
      const host = new URL(url.startsWith("http") ? url : `https://${url}`).host.toLowerCase();
      return (ALLOWED_LINK_HOSTS.has(host) ? url : "") + tail;
    } catch {
      return tail;
    }
  });
}

function removeForeignContacts(text: string): string {
  let out = text.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, (m) => (m.toLowerCase() === OUR_EMAIL ? m : brand.email.address));
  out = out.replace(/(?:\+?\d[\d\s-]{8,15}\d)/g, (m) => {
    const d = digitsOnly(m);
    if (d.length < 10 || d.length > 13) return m;
    return d.endsWith(OUR_PHONE) ? m : brand.phone.display;
  });
  return out;
}

function clampLength(text: string, max = MAX_REPLY_CHARS): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "), cut.lastIndexOf("\n"));
  return (end > max * 0.5 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…").trim();
}

export type OutputVerdict = { text: string; issue: ReplyIssue | null };

/** Check a model reply before it is shown. Rule-breaking replies are replaced with a safe answer. */
export function screenReply(raw: string): OutputVerdict {
  const text = normalizeText(raw);
  if (LEAK_MARKERS.some((p) => p.test(text))) return { text: SAFE_REPLIES.injection, issue: "leak" };
  if (PRICE_PATTERNS.some((p) => p.test(text))) return { text: SAFE_REPLIES.pricing, issue: "pricing" };
  if (GUARANTEE_PATTERNS.some((p) => p.test(text))) return { text: SAFE_REPLIES.guarantee, issue: "guarantee" };
  let out = stripMarkdown(text);
  out = removeForeignLinks(out);
  out = removeForeignContacts(out);
  out = clampLength(out.replace(/[ \t]{2,}/g, " ").trim());
  if (!out) return { text: SAFE_REPLIES.offTopic, issue: "offTopic" };
  return { text: out, issue: null };
}

/** Clean the lead summary the model writes for the CRM: plain text, no links or sensitive data. */
export function cleanSummary(raw: string): string {
  return clampLength(removeForeignLinks(stripMarkdown(redactSensitive(normalizeText(raw)).text)), 600);
}
