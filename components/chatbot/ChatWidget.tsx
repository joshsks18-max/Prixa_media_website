"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { services, type ServiceSlug } from "@/config/services";
import { brand, whatsappHref } from "@/config/brand";
import { Icon, WhatsAppGlyph } from "@/components/ui/Icon";
import { AiChat } from "./AiChat";

/**
 * Chat panel. Two clearly different modes:
 * - "ai": Prixa AI — Business Growth Assistant (only when the server has the chatbot enabled).
 * - "guide": a rule-based service guide. It is labelled as NOT an AI assistant.
 */
export function ChatWidget({ aiEnabled, onClose }: { aiEnabled: boolean; onClose: () => void }) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const previously = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    window.requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    });
    return () => {
      document.removeEventListener("keydown", onKey);
      previously?.focus?.();
    };
  }, [onClose]);

  return (
    <motion.div
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-2 bottom-[84px] z-[55] flex max-h-[min(640px,calc(100dvh-110px))] flex-col overflow-hidden rounded-[var(--radius-md)] border border-line bg-surface shadow-[0_30px_80px_-30px_hsl(var(--shadow-color)/0.55)] sm:inset-x-auto sm:right-4 sm:w-[400px] lg:bottom-24 lg:right-6"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 id={titleId} className="font-display text-base font-bold text-ink">
            {aiEnabled ? "Prixa AI — Business Growth Assistant" : "Find the right service"}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-2">
            <Icon name="info" size={13} />
            {aiEnabled
              ? "You are chatting with an AI assistant. It can make mistakes."
              : "Guided questions, not an AI assistant. A person replies to every enquiry."}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-bg-2 hover:text-ink"
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      {aiEnabled ? <AiChat /> : <ServiceGuide />}
    </motion.div>
  );
}

/* ------------------------------------------------------------------------- */
/* Non-AI service guide                                                      */
/* ------------------------------------------------------------------------- */

const challenges: { label: string; services: ServiceSlug[] }[] = [
  { label: "Not enough people know about my business", services: ["personal-branding"] },
  { label: "My marketing is not bringing enough enquiries", services: ["digital-marketing"] },
  { label: "My website is outdated or does not convert", services: ["web-development"] },
  { label: "Too much manual work and missed follow-ups", services: ["business-automation"] },
  {
    label: "Several of these",
    services: ["personal-branding", "digital-marketing", "web-development", "business-automation"],
  },
];

function ServiceGuide() {
  const [picked, setPicked] = useState<number | null>(null);
  const result = picked === null ? null : challenges[picked];

  return (
    <div className="flex-1 overflow-y-auto px-5 py-5" aria-live="polite">
      {!result ? (
        <fieldset>
          <legend className="font-display text-lg font-bold text-ink">What is your biggest challenge right now?</legend>
          <p className="mt-1 text-sm text-ink-2">Pick the closest match. You can change it anytime.</p>
          <div className="mt-4 grid gap-2">
            {challenges.map((c, i) => (
              <button
                key={c.label}
                type="button"
                data-autofocus={i === 0 ? true : undefined}
                onClick={() => setPicked(i)}
                className="flex items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-line px-4 py-3 text-left text-[0.9375rem] font-medium text-ink transition-colors hover:border-primary hover:bg-accent-bg"
              >
                {c.label}
                <Icon name="chevron-right" size={16} className="shrink-0 text-ink-2" />
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <div>
          <p className="text-sm text-ink-2">Based on your answer, start here:</p>
          <ul className="mt-3 space-y-2.5">
            {result.services.map((slug) => {
              const s = services.find((x) => x.slug === slug)!;
              return (
                <li key={slug} className="rounded-[var(--radius-sm)] border border-line p-4">
                  <p className="font-display font-bold text-ink">{s.name}</p>
                  <p className="mt-1 text-sm text-ink-2">{s.summary}</p>
                  <Link href={s.href} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                    Explore {s.name}
                    <Icon name="arrow-right" size={15} />
                  </Link>
                </li>
              );
            })}
          </ul>
          {result.services.length > 1 && (
            <p className="mt-3 text-sm text-ink-2">
              These work best together. We can plan them as one connected strategy in your free consultation.
            </p>
          )}
          <div className="mt-5 grid gap-2">
            <Link
              href="/enquiry"
              data-autofocus
              className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
            >
              Book a Free Consultation
            </Link>
            <a
              href={whatsappHref()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold text-ink hover:border-primary"
            >
              <WhatsAppGlyph size={18} /> Ask us on WhatsApp
            </a>
          </div>
          <button type="button" onClick={() => setPicked(null)} className="mt-4 text-sm font-medium text-primary hover:underline">
            Choose a different challenge
          </button>
        </div>
      )}
      <div className="mt-6 border-t border-line pt-4 text-sm text-ink-2">
        <p className="font-semibold text-ink">Common questions</p>
        <ul className="mt-2 space-y-1.5">
          <li>
            <Link href="/#faq" className="hover:text-primary">
              How much do your services cost?
            </Link>
          </li>
          <li>
            <Link href="/#faq" className="hover:text-primary">
              What happens during the free consultation?
            </Link>
          </li>
          <li>
            <Link href="/#faq" className="hover:text-primary">
              How soon will I receive a response?
            </Link>
          </li>
        </ul>
        <p className="mt-4 text-xs">
          We reply {brand.responseCommitment}, {brand.hours.short}.
        </p>
      </div>
    </div>
  );
}
