import "server-only";
import { serviceIds, suggestInputSchema } from "./schema";
import { SUGGESTION_FALLBACK_TEXT, type ChatTurn, type GroqResult as ProviderResult } from "./groq";

/**
 * Google Gemini (free tier) provider for the website assistant, via the Gemini API REST endpoint
 * with plain fetch. Google's free tier has daily limits; when it answers "too many requests"
 * (429 RESOURCE_EXHAUSTED) or rejects the key, the website switches the visitor to the guided questions.
 *
 * Note: on the free tier Google may use prompts and replies to improve its products. The privacy
 * policy says so, and the chat asks visitors not to share sensitive details.
 */

export const GEMINI_DEFAULT_MODEL = "gemini-3.5-flash-lite";
export const geminiEndpoint = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

const suggestFunction = {
  name: "suggest_services",
  description:
    "Record which Prixa Media services fit the visitor and a short summary of their need. The website then shows a callback form. Call once, when the need is clear.",
  parameters: {
    type: "object",
    required: ["services", "summary"],
    properties: {
      services: {
        type: "array",
        items: { type: "string", enum: serviceIds },
        description: "Matching service ids.",
      },
      summary: { type: "string", description: "One to three sentences describing the visitor's business and need." },
    },
  },
};

/** Google's own content filters, on top of our guardrails (lib/chat/guardrails.ts). */
export const GEMINI_SAFETY_SETTINGS = [
  "HARM_CATEGORY_HARASSMENT",
  "HARM_CATEGORY_HATE_SPEECH",
  "HARM_CATEGORY_SEXUALLY_EXPLICIT",
  "HARM_CATEGORY_DANGEROUS_CONTENT",
].map((category) => ({ category, threshold: "BLOCK_MEDIUM_AND_ABOVE" }));

/** Finish reasons meaning Google withheld the reply for safety or policy reasons. */
const BLOCKED_FINISH = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION", "IMAGE_SAFETY"]);

export async function geminiReply(opts: {
  apiKey: string;
  model: string;
  system: string;
  messages: ChatTurn[];
  maxTokens: number;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}): Promise<ProviderResult> {
  const doFetch = opts.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch(geminiEndpoint(opts.model), {
      method: "POST",
      headers: { "x-goog-api-key": opts.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.system }] },
        contents: opts.messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        tools: [{ functionDeclarations: [suggestFunction] }],
        toolConfig: { functionCallingConfig: { mode: "AUTO" } },
        safetySettings: GEMINI_SAFETY_SETTINGS,
        generationConfig: { maxOutputTokens: opts.maxTokens, temperature: 0.4 },
      }),
      signal: opts.signal ?? AbortSignal.timeout(30_000),
    });
  } catch {
    return { ok: false, reason: "unavailable" };
  }

  if (res.status === 429 || res.status === 401 || res.status === 403) return { ok: false, reason: "quota" };
  if (!res.ok) {
    // An invalid or deleted key comes back as 400 API_KEY_INVALID.
    const err = await res.text().catch(() => "");
    return { ok: false, reason: /API_KEY_INVALID|API key/i.test(err) ? "quota" : "unavailable" };
  }

  type GenerateResponse = {
    candidates?: {
      finishReason?: string;
      content?: { parts?: { text?: string; thought?: boolean; functionCall?: { name?: string; args?: unknown } }[] };
    }[];
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    promptFeedback?: { blockReason?: string };
  };
  const data = (await res.json().catch(() => null)) as GenerateResponse | null;
  if (data?.promptFeedback?.blockReason) return { ok: false, reason: "blocked" };
  const finish = data?.candidates?.[0]?.finishReason;
  if (finish && BLOCKED_FINISH.has(finish)) return { ok: false, reason: "blocked" };
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!parts) return { ok: false, reason: "unavailable" };

  let suggestion: { services: string[]; summary: string } | null = null;
  let text = "";
  for (const part of parts) {
    if (part.thought) continue;
    if (typeof part.text === "string") text += part.text;
    if (part.functionCall?.name === "suggest_services") {
      const parsed = suggestInputSchema.safeParse(part.functionCall.args);
      if (parsed.success) suggestion = { services: [...new Set(parsed.data.services)], summary: parsed.data.summary };
    }
  }
  text = text.trim();
  if (!text && suggestion) text = SUGGESTION_FALLBACK_TEXT;
  if (!text) return { ok: false, reason: "unavailable" };

  return {
    ok: true,
    text,
    suggestion,
    usage: { input: data?.usageMetadata?.promptTokenCount ?? 0, output: data?.usageMetadata?.candidatesTokenCount ?? 0 },
  };
}
