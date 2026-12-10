export const LEAD_STATUSES = [
  "new",
  "contacted",
  "consultation_scheduled",
  "strategy_discussion",
  "proposal_sent",
  "negotiation",
  "won",
  "lost",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

/** Each status has a text label AND a distinct glyph, so status is never shown by colour alone. */
export const statusMeta: Record<LeadStatus, { label: string; glyph: string; tone: string }> = {
  new: { label: "New", glyph: "●", tone: "text-primary bg-accent-bg border-primary/30" },
  contacted: { label: "Contacted", glyph: "◐", tone: "text-ink bg-bg-2 border-line-strong" },
  consultation_scheduled: { label: "Consultation scheduled", glyph: "◷", tone: "text-ink bg-bg-2 border-line-strong" },
  strategy_discussion: { label: "Strategy discussion", glyph: "◆", tone: "text-ink bg-bg-2 border-line-strong" },
  proposal_sent: { label: "Proposal sent", glyph: "✉", tone: "text-ink bg-bg-2 border-line-strong" },
  negotiation: { label: "Negotiation", glyph: "⇄", tone: "text-warning bg-bg-2 border-warning/40" },
  won: { label: "Won", glyph: "✓", tone: "text-success bg-bg-2 border-success/40" },
  lost: { label: "Lost", glyph: "✕", tone: "text-danger bg-bg-2 border-danger/40" },
};

export const LEAD_SOURCES = ["website_form", "chatbot", "whatsapp", "phone", "email", "referral", "manual", "other"] as const;
export const sourceLabel: Record<string, string> = {
  website_form: "Website form",
  chatbot: "Chatbot",
  whatsapp: "WhatsApp",
  phone: "Phone",
  email: "Email",
  referral: "Referral",
  manual: "Added manually",
  other: "Other",
};

export function isLeadStatus(v: unknown): v is LeadStatus {
  return typeof v === "string" && (LEAD_STATUSES as readonly string[]).includes(v);
}
