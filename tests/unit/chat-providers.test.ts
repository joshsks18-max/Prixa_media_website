import { describe, expect, it, vi } from "vitest";
import { GROQ_ENDPOINT, SUGGESTION_FALLBACK_TEXT, groqReply } from "@/lib/chat/groq";
import { aiProviderFor, type ServerEnv } from "@/lib/server-env";

const base = { apiKey: "test-key", model: "openai/gpt-oss-20b", system: "sys", maxTokens: 500 };
const msgs = [{ role: "user" as const, content: "I run a clinic and need more patients." }];

function fakeFetch(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
}

describe("Groq provider (mocked, never calls the real API)", () => {
  it("returns the reply text and a validated service suggestion", async () => {
    const f = fakeFetch(200, {
      choices: [
        {
          message: {
            content: "Personal branding would help.",
            tool_calls: [
              {
                function: {
                  name: "suggest_services",
                  arguments: JSON.stringify({ services: ["personal-branding", "personal-branding"], summary: "Clinic wants more patients." }),
                },
              },
            ],
          },
        },
      ],
      usage: { prompt_tokens: 100, completion_tokens: 20 },
    });
    const r = await groqReply({ ...base, messages: msgs, fetchImpl: f });
    expect(r).toEqual({
      ok: true,
      text: "Personal branding would help.",
      suggestion: { services: ["personal-branding"], summary: "Clinic wants more patients." },
      usage: { input: 100, output: 20 },
    });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(GROQ_ENDPOINT);
    const sent = JSON.parse(String(init.body));
    expect(sent.messages[0]).toEqual({ role: "system", content: "sys" });
    expect(sent.include_reasoning).toBe(false);
    expect(sent.max_completion_tokens).toBe(500);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
  });

  it("ignores suggestions for services that do not exist", async () => {
    const f = fakeFetch(200, {
      choices: [{ message: { content: "Hi", tool_calls: [{ function: { name: "suggest_services", arguments: '{"services":["seo-magic"],"summary":"x"}' } }] } }],
    });
    const r = await groqReply({ ...base, messages: msgs, fetchImpl: f });
    expect(r.ok && r.suggestion).toBe(null);
  });

  it("writes a short reply when the model only called the tool", async () => {
    const f = fakeFetch(200, {
      choices: [{ message: { content: null, tool_calls: [{ function: { name: "suggest_services", arguments: '{"services":["web-development"],"summary":"Needs a site."}' } }] } }],
    });
    const r = await groqReply({ ...base, messages: msgs, fetchImpl: f });
    expect(r.ok && r.text).toBe(SUGGESTION_FALLBACK_TEXT);
  });

  it("reports quota when the free plan limit is reached or the key is rejected", async () => {
    for (const status of [429, 401, 403]) {
      const r = await groqReply({ ...base, messages: msgs, fetchImpl: fakeFetch(status, { error: { message: "limit" } }) });
      expect(r).toEqual({ ok: false, reason: "quota" });
    }
  });

  it("reports unavailable on server errors, network errors and empty replies", async () => {
    expect(await groqReply({ ...base, messages: msgs, fetchImpl: fakeFetch(500, {}) })).toEqual({ ok: false, reason: "unavailable" });
    const broken = vi.fn(async () => {
      throw new Error("network");
    });
    expect(await groqReply({ ...base, messages: msgs, fetchImpl: broken })).toEqual({ ok: false, reason: "unavailable" });
    expect(await groqReply({ ...base, messages: msgs, fetchImpl: fakeFetch(200, { choices: [{ message: { content: "" } }] }) })).toEqual({
      ok: false,
      reason: "unavailable",
    });
  });
});

describe("AI provider choice", () => {
  const env = (e: Partial<ServerEnv>) => e as ServerEnv;
  it("uses Groq when its key is set", () => {
    expect(aiProviderFor(env({ GROQ_API_KEY: "k" }))).toBe("groq");
    expect(aiProviderFor(env({ GROQ_API_KEY: "k", ANTHROPIC_API_KEY: "a", ANTHROPIC_MODEL: "m" }))).toBe("groq");
  });
  it("falls back to Anthropic only when it is fully configured", () => {
    expect(aiProviderFor(env({ ANTHROPIC_API_KEY: "a", ANTHROPIC_MODEL: "m" }))).toBe("anthropic");
    expect(aiProviderFor(env({ ANTHROPIC_API_KEY: "a" }))).toBe(null);
  });
  it("respects an explicit choice and is off when that provider has no key", () => {
    expect(aiProviderFor(env({ AI_PROVIDER: "anthropic", GROQ_API_KEY: "k" }))).toBe(null);
    expect(aiProviderFor(env({ AI_PROVIDER: "groq", ANTHROPIC_API_KEY: "a", ANTHROPIC_MODEL: "m" }))).toBe(null);
    expect(aiProviderFor(env({}))).toBe(null);
  });
});

describe("Gemini provider (mocked, never calls the real API)", async () => {
  const { geminiReply, geminiEndpoint } = await import("@/lib/chat/gemini");
  const gbase = { apiKey: "test-key", model: "gemini-3.5-flash-lite", system: "sys", maxTokens: 500 };
  const history = [
    { role: "user" as const, content: "Hi" },
    { role: "assistant" as const, content: "Hello, tell me about your business." },
    { role: "user" as const, content: "I run a clinic." },
  ];

  it("sends the system prompt and history in Gemini's format and reads text and the suggestion", async () => {
    const f = fakeFetch(200, {
      candidates: [
        {
          content: {
            parts: [
              { text: "thinking...", thought: true },
              { text: "Personal branding fits well." },
              { functionCall: { name: "suggest_services", args: { services: ["personal-branding"], summary: "Clinic." } } },
            ],
          },
        },
      ],
      usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 10 },
    });
    const r = await geminiReply({ ...gbase, messages: history, fetchImpl: f });
    expect(r).toEqual({
      ok: true,
      text: "Personal branding fits well.",
      suggestion: { services: ["personal-branding"], summary: "Clinic." },
      usage: { input: 50, output: 10 },
    });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(geminiEndpoint("gemini-3.5-flash-lite"));
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
    const sent = JSON.parse(String(init.body));
    expect(sent.systemInstruction.parts[0].text).toBe("sys");
    expect(sent.contents.map((c: { role: string }) => c.role)).toEqual(["user", "model", "user"]);
    expect(sent.generationConfig.maxOutputTokens).toBe(500);
  });

  it("writes a short reply when Gemini only called the function", async () => {
    const f = fakeFetch(200, {
      candidates: [{ content: { parts: [{ functionCall: { name: "suggest_services", args: { services: ["web-development"], summary: "Site." } } }] } }],
    });
    const r = await geminiReply({ ...gbase, messages: msgs, fetchImpl: f });
    expect(r.ok && r.text).toBe(SUGGESTION_FALLBACK_TEXT);
  });

  it("reports quota on 429 and on an invalid key, unavailable on other errors", async () => {
    expect(await geminiReply({ ...gbase, messages: msgs, fetchImpl: fakeFetch(429, { error: { status: "RESOURCE_EXHAUSTED" } }) })).toEqual({ ok: false, reason: "quota" });
    expect(await geminiReply({ ...gbase, messages: msgs, fetchImpl: fakeFetch(400, { error: { details: [{ reason: "API_KEY_INVALID" }] } }) })).toEqual({ ok: false, reason: "quota" });
    expect(await geminiReply({ ...gbase, messages: msgs, fetchImpl: fakeFetch(500, {}) })).toEqual({ ok: false, reason: "unavailable" });
    expect(await geminiReply({ ...gbase, messages: msgs, fetchImpl: fakeFetch(200, { candidates: [{ finishReason: "SAFETY" }] }) })).toEqual({ ok: false, reason: "blocked" });
    expect(await geminiReply({ ...gbase, messages: msgs, fetchImpl: fakeFetch(200, { promptFeedback: { blockReason: "PROHIBITED_CONTENT" } }) })).toEqual({ ok: false, reason: "blocked" });
    expect(await geminiReply({ ...gbase, messages: msgs, fetchImpl: fakeFetch(200, { candidates: [{ finishReason: "STOP" }] }) })).toEqual({ ok: false, reason: "unavailable" });
  });

  it("asks Google to apply its safety filters", async () => {
    const f = fakeFetch(200, { candidates: [{ content: { parts: [{ text: "Hi" }] } }] });
    await geminiReply({ ...gbase, messages: msgs, fetchImpl: f });
    const sent = JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(sent.safetySettings).toHaveLength(4);
    expect(sent.safetySettings.every((s: { threshold: string }) => s.threshold === "BLOCK_MEDIUM_AND_ABOVE")).toBe(true);
  });

  it("is chosen first when its key is set", () => {
    const e = { GEMINI_API_KEY: "g", GROQ_API_KEY: "k" } as ServerEnv;
    expect(aiProviderFor(e)).toBe("gemini");
    expect(aiProviderFor({ ...e, AI_PROVIDER: "groq" } as ServerEnv)).toBe("groq");
  });
});
