import "server-only";
import { z } from "zod";
import { publicEnv } from "./env";

const bool = z
  .string()
  .optional()
  // Trimmed and case-insensitive: values pasted into a host dashboard can carry stray spaces or newlines.
  .transform((v) => ["true", "1"].includes((v ?? "").trim().toLowerCase()));
const opt = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? v.trim() : undefined));

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: opt,
  ADMIN_EMAIL: opt.pipe(z.string().email().optional()),
  ANTHROPIC_API_KEY: opt,
  ANTHROPIC_MODEL: opt,
  /** Which AI service powers the assistant: "gemini" or "groq" (free tiers) or "anthropic" (paid). */
  AI_PROVIDER: opt.pipe(z.enum(["gemini", "groq", "anthropic"]).optional()),
  GEMINI_API_KEY: opt,
  GEMINI_MODEL: opt,
  GROQ_API_KEY: opt,
  GROQ_MODEL: opt,
  AI_MAX_MESSAGES_PER_SESSION: opt.transform((v) => (v ? Number(v) : 16)).pipe(z.number().int().min(2).max(60)),
  AI_MAX_OUTPUT_TOKENS: opt.transform((v) => (v ? Number(v) : 1500)).pipe(z.number().int().min(300).max(4000)),
  AI_DAILY_REQUEST_LIMIT: opt.transform((v) => (v ? Number(v) : 200)).pipe(z.number().int().min(1).max(100000)),
  RESEND_API_KEY: opt,
  EMAIL_FROM: opt,
  OWNER_NOTIFICATION_EMAIL: opt.pipe(z.string().email().optional()),
  WHATSAPP_ACCESS_TOKEN: opt,
  WHATSAPP_PHONE_NUMBER_ID: opt,
  WHATSAPP_BUSINESS_ACCOUNT_ID: opt,
  WHATSAPP_APP_SECRET: opt,
  WHATSAPP_VERIFY_TOKEN: opt,
  WHATSAPP_TEMPLATE_NAME: opt,
  WHATSAPP_TEMPLATE_LANGUAGE: opt.transform((v) => v ?? "en"),
  WHATSAPP_API_VERSION: opt.transform((v) => v ?? "v23.0"),
  TURNSTILE_SECRET_KEY: opt,
  CRON_SECRET: opt.pipe(z.string().min(24).optional()),
  UNSUBSCRIBE_SECRET: opt.pipe(z.string().min(24).optional()),
  IP_HASH_SALT: opt,
  ENABLE_AI_CHATBOT: bool,
  ENABLE_EMAIL_AUTOMATION: bool,
  ENABLE_WHATSAPP_AUTOMATION: bool,
  ENABLE_SCHEDULED_FOLLOWUPS: bool,
  ENABLE_ANALYTICS: bool,
  ENABLE_ADVANCED_3D: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | null = null;

/** Validates server env once per process. Throws a readable error at startup when a value is malformed. */
export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid server environment configuration: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

/** Resets the cache (tests only). */
export function __resetServerEnvForTests() {
  cached = null;
}

/**
 * Effective feature flags: a flag is only on when it is enabled AND every credential it needs exists.
 * Tests and development never send real messages: NODE_ENV=test forces providers off.
 */
export function flags() {
  const env = serverEnv();
  const isTest = process.env.NODE_ENV === "test" || process.env.PRIXA_DISABLE_PROVIDERS === "true";
  const supabase = Boolean(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL && publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY && env.SUPABASE_SERVICE_ROLE_KEY,
  );
  const aiProvider = aiProviderFor(env);
  return {
    supabase,
    /** The AI assistant is on only when switched on AND the chosen provider has its key. Otherwise visitors get the guided questions. */
    aiChatbot: !isTest && env.ENABLE_AI_CHATBOT && aiProvider !== null,
    aiProvider,
    email: !isTest && env.ENABLE_EMAIL_AUTOMATION && Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
    whatsapp:
      !isTest &&
      env.ENABLE_WHATSAPP_AUTOMATION &&
      Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_TEMPLATE_NAME),
    scheduledFollowups: env.ENABLE_SCHEDULED_FOLLOWUPS && Boolean(env.CRON_SECRET),
    analytics:
      env.ENABLE_ANALYTICS &&
      Boolean(publicEnv.NEXT_PUBLIC_GA_MEASUREMENT_ID || publicEnv.NEXT_PUBLIC_META_PIXEL_ID),
    advanced3d: env.ENABLE_ADVANCED_3D,
    turnstile: Boolean(publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY),
  };
}

export type Flags = ReturnType<typeof flags>;

/**
 * The AI provider to use, or null when its credentials are missing.
 * AI_PROVIDER picks one explicitly; otherwise the first with a key wins: Gemini, Groq, then Anthropic.
 */
export function aiProviderFor(env: ServerEnv): "gemini" | "groq" | "anthropic" | null {
  const geminiReady = Boolean(env.GEMINI_API_KEY);
  const groqReady = Boolean(env.GROQ_API_KEY);
  const anthropicReady = Boolean(env.ANTHROPIC_API_KEY && env.ANTHROPIC_MODEL);
  if (env.AI_PROVIDER === "gemini") return geminiReady ? "gemini" : null;
  if (env.AI_PROVIDER === "groq") return groqReady ? "groq" : null;
  if (env.AI_PROVIDER === "anthropic") return anthropicReady ? "anthropic" : null;
  if (geminiReady) return "gemini";
  if (groqReady) return "groq";
  if (anthropicReady) return "anthropic";
  return null;
}
