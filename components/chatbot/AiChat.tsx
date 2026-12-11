"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { services } from "@/config/services";
import { brand } from "@/config/brand";
import { Icon } from "@/components/ui/Icon";
import { track } from "@/lib/analytics/events";
import { ChatLeadForm } from "./ChatLeadForm";

type Msg = { role: "user" | "assistant"; content: string };

const suggestionSchema = z.object({
  services: z.array(z.enum(services.map((s) => s.slug) as [string, ...string[]])).min(1).max(4),
  summary: z.string().min(1).max(1200),
});
type Suggestion = z.infer<typeof suggestionSchema>;

const MAX_INPUT = 800;

function newSessionId() {
  return crypto.randomUUID();
}

/** Server codes that mean "the AI can't answer now": switch the visitor to the guided questions. */
const FALLBACK_CODES = new Set(["disabled", "fallback", "unavailable"]);

export function AiChat({ onFallback }: { onFallback?: () => void }) {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Hi, I'm Prixa AI, an AI assistant for Prixa Media. Tell me a little about your business and what you'd like to improve, and I'll suggest where to start.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const sessionId = useRef<string>("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      sessionId.current = sessionStorage.getItem("prixa-chat-session") || newSessionId();
      sessionStorage.setItem("prixa-chat-session", sessionId.current);
    } catch {
      sessionId.current = newSessionId();
    }
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, suggestion]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setError(null);
    setInput("");
    const history: Msg[] = [...messages, { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setBusy(true);
    track("chatbot_message", { mode: "ai" });

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The greeting is UI-only, so it is not sent.
        body: JSON.stringify({ sessionId: sessionId.current, messages: history.slice(1) }),
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
        if (data.code && FALLBACK_CODES.has(data.code) && onFallback) {
          onFallback();
          return;
        }
        if (data.code === "limit") setLimitReached(true);
        throw new Error(data.error || "The assistant is unavailable right now.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let acc = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (!line) continue;
          const evt = JSON.parse(line) as { t: string; v?: string; services?: string[]; summary?: string; message?: string };
          if (evt.t === "text" && evt.v) {
            acc += evt.v;
            setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: acc }]);
          } else if (evt.t === "suggest") {
            const parsed = suggestionSchema.safeParse({ services: evt.services, summary: evt.summary });
            if (parsed.success) setSuggestion(parsed.data);
          } else if (evt.t === "limit") {
            setLimitReached(true);
          } else if (evt.t === "error") {
            throw new Error(evt.message || "The assistant stopped unexpectedly.");
          }
        }
      }
      if (!acc) setMessages((m) => m.slice(0, -1));
    } catch (err) {
      setMessages((m) => (m[m.length - 1]?.content === "" ? m.slice(0, -1) : m));
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4" aria-live="polite" aria-relevant="additions text">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <p
              className={`max-w-[85%] whitespace-pre-wrap rounded-[var(--radius-sm)] px-3.5 py-2.5 text-[0.9375rem] leading-relaxed ${
                m.role === "user" ? "bg-primary text-on-primary" : "bg-bg-2 text-ink"
              }`}
            >
              <span className="sr-only">{m.role === "user" ? "You: " : "Prixa AI: "}</span>
              {m.content || <span className="inline-block animate-pulse">Thinking…</span>}
            </p>
          </div>
        ))}
        {suggestion && <ChatLeadForm suggestion={suggestion} />}
        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-danger/40 px-3 py-2 text-sm text-danger">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            <span>
              {error} You can also <a className="underline" href="/enquiry">send an enquiry</a> or call {brand.phone.display}.
            </span>
          </p>
        )}
      </div>
      {limitReached ? (
        <div className="border-t border-line px-5 py-4 text-sm text-ink-2">
          This conversation has reached its length limit.{" "}
          <a href="/enquiry" className="font-semibold text-primary underline">
            Book a free consultation
          </a>{" "}
          to continue with our team.
        </div>
      ) : (
        <form onSubmit={send} className="border-t border-line p-3">
          <label htmlFor="chat-input" className="sr-only">
            Message Prixa AI
          </label>
          <div className="flex items-end gap-2">
            <textarea
              id="chat-input"
              data-autofocus
              rows={1}
              maxLength={MAX_INPUT}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Describe your business or challenge…"
              className="max-h-32 min-h-11 flex-1 resize-none rounded-[var(--radius-sm)] border border-line bg-bg px-3 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-2/70 focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary disabled:opacity-50"
            >
              <Icon name="send" size={18} />
            </button>
          </div>
          <p className="mt-2 px-1 text-[0.75rem] text-ink-2">
            Replies are generated by AI and may be reviewed by our AI provider. Please don&apos;t share passwords, bank details or confidential customer data.
          </p>
        </form>
      )}
    </>
  );
}
