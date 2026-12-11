"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  findOption,
  guideFaqs,
  guideIntro,
  guidePerson,
  guideQuestions,
  guideResult,
  recommendServices,
  summariseAnswers,
  type GuideAnswers,
} from "@/config/chat-guide";
import { brand, whatsappHref } from "@/config/brand";
import { services, type ServiceSlug } from "@/config/services";
import { Icon, WhatsAppGlyph } from "@/components/ui/Icon";
import { track } from "@/lib/analytics/events";
import { ChatLeadForm } from "./ChatLeadForm";

/**
 * Guided, button-driven assistant. It is not an AI: every message comes from config/chat-guide.ts.
 * The conversation is derived from a small state object, so "Back" and "Start over" are exact.
 */

type Stage =
  | { kind: "start" }
  | { kind: "question"; index: number }
  | { kind: "result" }
  | { kind: "faq"; open: number | null }
  | { kind: "person" };

type Line = { from: "guide" | "you"; text: string };

export function GuidedChat() {
  const [stage, setStage] = useState<Stage>({ kind: "start" });
  const [answers, setAnswers] = useState<GuideAnswers>({});
  const [startChoice, setStartChoice] = useState<string | null>(null);
  const [leadOpen, setLeadOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);

  const recommended: ServiceSlug[] = stage.kind === "result" ? recommendServices(answers) : [];

  // Keep the newest message in view and move focus to the first new option.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    optionsRef.current?.querySelector<HTMLElement>("button, a")?.focus({ preventScroll: true });
  }, [stage]);

  useEffect(() => {
    if (leadOpen) document.getElementById("chat-fullName")?.focus({ preventScroll: true });
  }, [leadOpen]);

  const transcript: Line[] = [{ from: "guide", text: guideIntro.greeting }];
  if (startChoice) {
    transcript.push({ from: "you", text: guideIntro.startOptions.find((o) => o.id === startChoice)!.label });
  }
  if (stage.kind === "question" || stage.kind === "result") {
    const upTo = stage.kind === "question" ? stage.index : guideQuestions.length;
    for (let i = 0; i <= Math.min(upTo, guideQuestions.length - 1); i++) {
      const q = guideQuestions[i];
      transcript.push({ from: "guide", text: q.prompt });
      const opt = i < upTo ? findOption(q.id, answers[q.id]) : undefined;
      if (opt) transcript.push({ from: "you", text: opt.label });
    }
  }
  if (stage.kind === "faq") {
    transcript.push({ from: "guide", text: "Sure. Pick a question:" });
    if (stage.open !== null) {
      transcript.push({ from: "you", text: guideFaqs[stage.open].q });
      transcript.push({ from: "guide", text: guideFaqs[stage.open].a });
    }
  }
  if (stage.kind === "person") transcript.push({ from: "guide", text: guidePerson.prompt });
  if (stage.kind === "result") {
    const intro =
      recommended.length === services.length
        ? guideResult.all
        : recommended.length > 1
          ? guideResult.multiple
          : guideResult.single;
    transcript.push({ from: "guide", text: intro });
  }

  function start(id: string) {
    setStartChoice(id);
    setLeadOpen(false);
    track("chatbot_message", { mode: "guide", category: `start_${id}` });
    if (id === "recommend") setStage({ kind: "question", index: 0 });
    else if (id === "faq") setStage({ kind: "faq", open: null });
    else setStage({ kind: "person" });
  }

  function answer(index: number, optionId: string) {
    const q = guideQuestions[index];
    const next = { ...answers, [q.id]: optionId };
    setAnswers(next);
    track("chatbot_message", { mode: "guide", category: q.id });
    if (index + 1 < guideQuestions.length) {
      setStage({ kind: "question", index: index + 1 });
    } else {
      const recs = recommendServices(next);
      track("chatbot_message", { mode: "guide", category: "result", services_count: recs.length });
      setStage({ kind: "result" });
    }
  }

  function back() {
    setLeadOpen(false);
    if (stage.kind === "result") return setStage({ kind: "question", index: guideQuestions.length - 1 });
    if (stage.kind === "question" && stage.index > 0) return setStage({ kind: "question", index: stage.index - 1 });
    if (stage.kind === "faq" && stage.open !== null) return setStage({ kind: "faq", open: null });
    restart();
  }

  function restart() {
    setAnswers({});
    setStartChoice(null);
    setLeadOpen(false);
    setStage({ kind: "start" });
  }

  return (
    <div ref={listRef} className="flex-1 overflow-y-auto px-5 py-4">
      <ol className="space-y-3" aria-live="polite" aria-relevant="additions text" aria-label="Conversation">
        {transcript.map((m, i) => (
          <li key={i} className={m.from === "you" ? "flex justify-end" : "flex justify-start"}>
            <p
              className={`max-w-[85%] rounded-[var(--radius-sm)] px-3.5 py-2.5 text-[0.9375rem] leading-relaxed ${
                m.from === "you" ? "bg-primary text-on-primary" : "bg-bg-2 text-ink"
              }`}
            >
              <span className="sr-only">{m.from === "you" ? "You: " : "Guide: "}</span>
              {m.text}
            </p>
          </li>
        ))}
      </ol>

      <div ref={optionsRef} className="mt-4">
        {stage.kind === "start" && (
          <OptionList label="How can I help?" options={guideIntro.startOptions} onPick={start} />
        )}

        {stage.kind === "question" && (
          <OptionList
            label={guideQuestions[stage.index].prompt}
            options={guideQuestions[stage.index].options}
            selected={answers[guideQuestions[stage.index].id]}
            onPick={(id) => answer(stage.index, id)}
          />
        )}

        {stage.kind === "result" && (
          <div className="space-y-3">
            <ul className="space-y-2.5">
              {recommended.map((slug) => {
                const s = services.find((x) => x.slug === slug)!;
                return (
                  <li key={slug} className="rounded-[var(--radius-sm)] border border-line p-4">
                    <p className="font-display font-bold text-ink">{s.name}</p>
                    <p className="mt-1 text-sm text-ink-2">{s.summary}</p>
                    <Link
                      href={s.href}
                      className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                    >
                      Explore {s.name}
                      <Icon name="arrow-right" size={15} />
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="text-sm text-ink-2">{guideResult.note}</p>
            {!leadOpen ? (
              <>
                <p className="text-[0.9375rem] font-medium text-ink">{guideResult.leadPrompt}</p>
                <div className="grid gap-2">
                  <button type="button" onClick={() => setLeadOpen(true)} className={primaryBtn}>
                    Yes, request a free callback
                  </button>
                  <ContactLinks />
                </div>
              </>
            ) : (
              <ChatLeadForm suggestion={{ services: recommended, summary: summariseAnswers(answers) }} startOpen mode="guide" />
            )}
          </div>
        )}

        {stage.kind === "faq" && (
          <div className="space-y-3">
            <OptionList
              label="Common questions"
              options={guideFaqs.map((f, i) => ({ id: String(i), label: f.q }))}
              selected={stage.open === null ? undefined : String(stage.open)}
              onPick={(id) => setStage({ kind: "faq", open: Number(id) })}
            />
            <button type="button" onClick={() => start("recommend")} className={secondaryBtn}>
              Help me find the right service
            </button>
          </div>
        )}

        {stage.kind === "person" && (
          <div className="space-y-3">
            <div className="grid gap-2">
              <ContactLinks />
              <a href={brand.phone.href} className={secondaryBtn} onClick={() => track("phone_click", { location: "chat" })}>
                <Icon name="phone" size={17} /> Call {brand.phone.display}
              </a>
            </div>
            {!leadOpen ? (
              <button type="button" onClick={() => setLeadOpen(true)} className={secondaryBtn}>
                Leave my details for a callback
              </button>
            ) : (
              <ChatLeadForm
                suggestion={{ services: [], summary: "Sent from the website guide. Asked to talk to a person." }}
                startOpen
                mode="guide"
              />
            )}
            <p className="text-xs text-ink-2">
              We reply {brand.responseCommitment}, {brand.hours.short}.
            </p>
          </div>
        )}

        {stage.kind !== "start" && (
          <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-sm">
            <button type="button" onClick={back} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              <Icon name="arrow-left" size={15} /> Back
            </button>
            <button type="button" onClick={restart} className="font-medium text-ink-2 hover:text-primary hover:underline">
              Start over
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const primaryBtn =
  "inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover";
const secondaryBtn =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold text-ink hover:border-primary";

function ContactLinks() {
  return (
    <>
      <Link href="/enquiry" className={secondaryBtn}>
        Book a Free Consultation
      </Link>
      <a
        href={whatsappHref()}
        target="_blank"
        rel="noopener noreferrer"
        className={secondaryBtn}
        onClick={() => track("whatsapp_click", { location: "chat" })}
      >
        <WhatsAppGlyph size={18} /> Message us on WhatsApp
      </a>
    </>
  );
}

function OptionList({
  label,
  options,
  selected,
  onPick,
}: {
  label: string;
  options: readonly { id: string; label: string }[];
  selected?: string;
  onPick: (id: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onPick(o.id)}
          aria-pressed={selected === o.id ? true : undefined}
          className="flex items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-line px-4 py-3 text-left text-[0.9375rem] font-medium text-ink transition-colors hover:border-primary hover:bg-accent-bg aria-pressed:border-primary aria-pressed:bg-accent-bg"
        >
          {o.label}
          <Icon name={selected === o.id ? "check" : "chevron-right"} size={16} className="shrink-0 text-ink-2" />
        </button>
      ))}
    </div>
  );
}
