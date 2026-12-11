import "server-only";
import { suggestInputSchema, serviceIds } from "./schema";

/**
 * Groq (free plan) provider for the website assistant. Uses Groq's OpenAI-compatible
 * Chat Completions endpoint with plain fetch, so no extra SDK is needed.
 *
 * Groq's free plan has daily request and token limits. When it says "too many requests" (429)
 * we report `quota`, and the website switches the visitor to the guided questions instead.
 */

export const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
export const GROQ_DEFAULT_MODEL = "openai/gpt-oss-20b";

export type ChatTurn = { role: "user" | "assistant"; content: string };

/** Result shape shared by the free-tier providers (Groq, Gemini). */
export type GroqResult =
  | {
      ok: true;
      text: string;
      suggestion: { services: string[]; summary: string } | null;
      usage: { input: number; output: number };
    }
  | { ok: false; reason: "quota" | "unavailable" | "blocked" };

const suggestTool = {
  type: "function",
  function: {
    name: "suggest_services",
    description:
      "Record which Prixa Media services fit the visitor and a short summary of their need. The website then shows a callback form. Call once, when the need is clear.",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["services", "summary"],
      properties: {
        services: { type: "array", items: { type: "string", enum: serviceIds }, description: "Matching service ids." },
        summary: { type: "string", description: "One to three sentences describing the visitor's business and need." },
      },
    },
  },
} as const;

/** Shown when the model only called the tool and wrote no reply of its own. */
export const SUGGESTION_FALLBACK_TEXT =
  "Thanks, that helps. I've noted a suggested starting point below. Leave your details and our team will call you back to talk it through in a free consultation.";

export async function groqReply(opts: {
  apiKey: string;
  model: string;
  system: string;
  messages: ChatTurn[];
  maxTokens: number;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}): Promise<GroqResult> {
  const doFetch = opts.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${opts.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: opts.model,
        messages: [{ role: "system", content: opts.system }, ...opts.messages],
        tools: [suggestTool],
        tool_choice: "auto",
        parallel_tool_calls: false,
        max_completion_tokens: opts.maxTokens,
        temperature: 0.4,
        ...(opts.model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low", include_reasoning: false } : {}),
      }),
      signal: opts.signal ?? AbortSignal.timeout(30_000),
    });
  } catch {
    return { ok: false, reason: "unavailable" };
  }

  // 429: free-plan limit reached. 401/403: key missing, revoked or the plan changed.
  if (res.status === 429 || res.status === 401 || res.status === 403 || res.status === 413) {
    return { ok: false, reason: "quota" };
  }
  if (!res.ok) return { ok: false, reason: "unavailable" };

  type Completion = {
    choices?: {
      finish_reason?: string;
      message?: {
        content?: string | null;
        tool_calls?: { function?: { name?: string; arguments?: string } }[];
      };
    }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const data = (await res.json().catch(() => null)) as Completion | null;
  const choice = data?.choices?.[0];
  if (choice?.finish_reason === "content_filter") return { ok: false, reason: "blocked" };
  if (!choice?.message) return { ok: false, reason: "unavailable" };

  let suggestion: { services: string[]; summary: string } | null = null;
  for (const call of choice.message.tool_calls ?? []) {
    if (call.function?.name !== "suggest_services") continue;
    try {
      const parsed = suggestInputSchema.safeParse(JSON.parse(call.function.arguments || "{}"));
      if (parsed.success) suggestion = { services: [...new Set(parsed.data.services)], summary: parsed.data.summary };
    } catch {
      /* ignore malformed tool arguments */
    }
  }

  let text = (choice.message.content ?? "").trim();
  if (!text && suggestion) text = SUGGESTION_FALLBACK_TEXT;
  if (!text) return { ok: false, reason: "unavailable" };

  return {
    ok: true,
    text,
    suggestion,
    usage: { input: data?.usage?.prompt_tokens ?? 0, output: data?.usage?.completion_tokens ?? 0 },
  };
}
