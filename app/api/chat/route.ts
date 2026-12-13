import Anthropic from "@anthropic-ai/sdk";
import { flags, serverEnv } from "@/lib/server-env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { clientIp, hashIdentifier, isSameOrigin } from "@/lib/security/request";
import { dbRateLimit, memoryRateLimit } from "@/lib/security/rate-limit";
import { buildSystemPrompt } from "@/lib/chat/prompt";
import { GROQ_DEFAULT_MODEL, groqReply } from "@/lib/chat/groq";
import { GEMINI_DEFAULT_MODEL, geminiReply } from "@/lib/chat/gemini";
import { chatRequestSchema, serviceIds, suggestInputSchema } from "@/lib/chat/schema";
import { readBodyCapped } from "@/lib/security/body";
import {
  MAX_HISTORY_MESSAGES,
  SAFE_REPLIES,
  cleanHistoryUserTurn,
  cleanSummary,
  screenReply,
  screenUserMessage,
} from "@/lib/chat/guardrails";

const SYSTEM = buildSystemPrompt();

const suggestTool: Anthropic.Beta.BetaTool = {
  name: "suggest_services",
  description:
    "Record which Prixa Media services fit the visitor and a short summary of their need. The website then shows a callback form. Call once, when the need is clear.",
  strict: true,
  eager_input_streaming: true,
  input_schema: {
    type: "object",
    additionalProperties: false,
    required: ["services", "summary"],
    properties: {
      services: { type: "array", items: { type: "string", enum: serviceIds }, description: "Matching service ids." },
      summary: { type: "string", description: "One to three sentences describing the visitor's business and need." },
    },
  },
};

function json(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function ndjson(events: Record<string, unknown>[]) {
  return new Response(events.map((e) => JSON.stringify(e)).join("\n") + "\n", {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/**
 * Whether the AI assistant is on right now. Pages built ahead of time ask this on load, so switching
 * ENABLE_AI_CHATBOT (or the AI key) in the host's settings takes effect without a rebuild.
 */
export async function GET() {
  return json({ ai: flags().aiChatbot }, 200);
}

export async function POST(request: Request) {
  const f = flags();
  const env = serverEnv();
  // "disabled" tells the browser to switch the visitor to the guided questions.
  if (!f.aiChatbot) return json({ error: "The AI assistant is switched off. Please use the guided questions or WhatsApp us.", code: "disabled" }, 503);
  if (!isSameOrigin(request.headers)) return json({ error: "Request blocked." }, 403);

  const raw = await readBodyCapped(request, 64_000);
  if (raw === null) return json({ error: "Conversation too long. Please start a new chat." }, 413);
  let parsed;
  try {
    parsed = chatRequestSchema.safeParse(JSON.parse(raw));
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  if (!parsed.success) return json({ error: "Invalid conversation." }, 400);
  const { sessionId, messages } = parsed.data;

  const userTurns = messages.filter((m) => m.role === "user").length;
  if (userTurns > env.AI_MAX_MESSAGES_PER_SESSION) {
    return json({ error: "This chat has reached its message limit. Leave your details or WhatsApp us to continue.", code: "limit" }, 429);
  }

  const ipHash = hashIdentifier(clientIp(request.headers));
  if (!memoryRateLimit(`chat:${ipHash}`, 20, 10 * 60_000)) {
    return json({ error: "Too many messages. Please wait a few minutes or WhatsApp us.", code: "limit" }, 429);
  }

  // Guardrails, step 1: check the newest visitor message. Attempts to override the rules, clearly
  // off-topic requests and spam get a fixed reply without calling the AI (no free quota used).
  const limitEvent = userTurns >= env.AI_MAX_MESSAGES_PER_SESSION ? [{ t: "limit" }] : [];
  const verdict = screenUserMessage(messages[messages.length - 1]!.content);
  if (verdict.action === "reply") return ndjson([{ t: "text", v: verdict.reply }, ...limitEvent]);

  // Step 2: send only recent turns, with sensitive data masked and earlier replies re-checked
  // (the browser sends the history, so it could contain text we never wrote).
  let recent = messages.slice(-MAX_HISTORY_MESSAGES);
  while (recent[0]?.role !== "user") recent = recent.slice(1);
  const modelMessages = recent.map((m, i) => ({
    role: m.role,
    content: i === recent.length - 1 ? verdict.text : m.role === "user" ? cleanHistoryUserTurn(m.content) : screenReply(m.content).text,
  }));
  const notice = verdict.redacted ? `${SAFE_REPLIES.sensitiveNote}\n\n` : "";
  const db = f.supabase ? supabaseAdmin() : null;
  if (db) {
    const today = new Date().toISOString().slice(0, 10);
    const okDaily = await dbRateLimit(db, "ai_daily", `all:${today}`, 86_400, env.AI_DAILY_REQUEST_LIMIT);
    const okIp = await dbRateLimit(db, "ai_ip", ipHash, 3600, 40);
    if (!okDaily || !okIp) {
      return json({ error: "The assistant has reached today's limit. Please WhatsApp or call us instead.", code: okDaily ? "limit" : "disabled" }, 429);
    }
  } else if (!memoryRateLimit("chat:daily", env.AI_DAILY_REQUEST_LIMIT, 86_400_000)) {
    return json({ error: "The assistant has reached today's limit. Please WhatsApp or call us instead.", code: "disabled" }, 429);
  }

  if (f.aiProvider === "gemini" || f.aiProvider === "groq") {
    const common = {
      system: SYSTEM,
      messages: modelMessages,
      maxTokens: env.AI_MAX_OUTPUT_TOKENS,
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]),
    };
    const result =
      f.aiProvider === "gemini"
        ? await geminiReply({ ...common, apiKey: env.GEMINI_API_KEY!, model: env.GEMINI_MODEL || GEMINI_DEFAULT_MODEL })
        : await groqReply({ ...common, apiKey: env.GROQ_API_KEY!, model: env.GROQ_MODEL || GROQ_DEFAULT_MODEL });
    if (!result.ok) {
      // The provider's own safety filter withheld the reply: answer politely instead.
      if (result.reason === "blocked") return ndjson([{ t: "text", v: notice + SAFE_REPLIES.blocked }, ...limitEvent]);
      // Free-plan limit reached or the key stopped working: the browser switches to the guided questions.
      return json(
        { error: "The AI assistant is resting for now, so here are our guided questions instead.", code: result.reason === "quota" ? "fallback" : "unavailable" },
        503,
      );
    }
    // Guardrails, step 3: check the reply (prices, promises, leaked instructions, links, markdown, length).
    const reply = screenReply(result.text);
    const events: Record<string, unknown>[] = [{ t: "text", v: notice + reply.text }];
    // A reply that leaked instructions is suspect, so its service suggestion is dropped too.
    if (result.suggestion && reply.issue !== "leak") {
      const summary = cleanSummary(result.suggestion.summary);
      if (summary) events.push({ t: "suggest", services: result.suggestion.services, summary });
    }
    events.push(...limitEvent);
    if (db) await recordUsage(db, hashIdentifier(`chat:${sessionId}`), result.usage);
    return ndjson(events);
  }

  // Anthropic (paid, off by default) streams its reply, so step 3 is not applied word by word here.
  // Its system prompt carries the same rules, and Anthropic adds its own refusal handling.

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 45_000 });
  const encoder = new TextEncoder();
  const sessionHash = hashIdentifier(`chat:${sessionId}`);

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (evt: Record<string, unknown>) => controller.enqueue(encoder.encode(JSON.stringify(evt) + "\n"));
      try {
        const stream = client.beta.messages.stream(
          {
            model: env.ANTHROPIC_MODEL!,
            max_tokens: env.AI_MAX_OUTPUT_TOKENS,
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            output_config: { effort: "low" },
            system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
            tools: [suggestTool],
            tool_choice: { type: "auto", disable_parallel_tool_use: true },
            messages: modelMessages,
          },
          { signal: request.signal },
        );

        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            send({ t: "text", v: event.delta.text });
          }
        }
        const final = await stream.finalMessage();

        if (final.stop_reason === "refusal") {
          send({ t: "text", v: "\n\nI can't help with that here. For anything about growing your business, I'm happy to help, or you can WhatsApp the team." });
        } else if (final.stop_reason !== "max_tokens") {
          for (const block of final.content) {
            if (block.type === "tool_use" && block.name === "suggest_services") {
              const input = suggestInputSchema.safeParse(block.input);
              if (input.success) send({ t: "suggest", services: [...new Set(input.data.services)], summary: cleanSummary(input.data.summary) });
            }
          }
        }
        if (userTurns >= env.AI_MAX_MESSAGES_PER_SESSION) send({ t: "limit" });

        // Usage accounting only: we never store chat content.
        if (db) {
          await recordUsage(db, sessionHash, { input: final.usage.input_tokens ?? 0, output: final.usage.output_tokens ?? 0 });
        }
      } catch (err) {
        const message =
          err instanceof Anthropic.RateLimitError
            ? "The assistant is busy right now. Please try again in a minute or WhatsApp us."
            : err instanceof Anthropic.APIError
              ? "The assistant is unavailable right now. Please WhatsApp or call us."
              : "The assistant stopped unexpectedly. Please try again.";
        send({ t: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}

/** Usage accounting only: we never store chat content. */
async function recordUsage(db: NonNullable<ReturnType<typeof supabaseAdmin>>, sessionHash: string, usage: { input: number; output: number }) {
  const { data: existing } = await db
    .from("chatbot_sessions")
    .select("id, message_count, input_tokens, output_tokens")
    .eq("session_hash", sessionHash)
    .maybeSingle();
  if (existing) {
    await db
      .from("chatbot_sessions")
      .update({
        message_count: existing.message_count + 1,
        input_tokens: existing.input_tokens + usage.input,
        output_tokens: existing.output_tokens + usage.output,
      })
      .eq("id", existing.id);
  } else {
    await db.from("chatbot_sessions").insert({ session_hash: sessionHash, message_count: 1, input_tokens: usage.input, output_tokens: usage.output });
  }
}
