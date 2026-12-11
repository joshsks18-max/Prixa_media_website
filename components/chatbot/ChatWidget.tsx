"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Icon } from "@/components/ui/Icon";
import { AiChat } from "./AiChat";
import { GuidedChat } from "./GuidedChat";

/**
 * Chat panel. Two clearly different modes:
 * - "ai": Prixa AI — Business Growth Assistant (only when the server has the chatbot enabled).
 * - "guide": a scripted, button-driven guide (config/chat-guide.ts). It is labelled as NOT an AI assistant.
 * Switching ENABLE_AI_CHATBOT on (with an API key) swaps the guide for the AI chat; nothing else changes.
 */
const FALLBACK_KEY = "prixa-ai-fallback";

export function ChatWidget({ aiEnabled, onClose }: { aiEnabled: boolean; onClose: () => void }) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // If the AI is out of free quota (or fails), switch to the guided questions for the rest of the visit.
  const [fellBack, setFellBack] = useState(() => {
    try {
      return sessionStorage.getItem(FALLBACK_KEY) === "1";
    } catch {
      return false;
    }
  });
  const showAi = aiEnabled && !fellBack;
  const fallBack = () => {
    try {
      sessionStorage.setItem(FALLBACK_KEY, "1");
    } catch {
      /* ignore */
    }
    setFellBack(true);
  };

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
      className="fixed inset-x-2 bottom-[calc(84px+var(--dock-offset,0px))] z-[55] flex max-h-[min(640px,calc(100dvh-110px-var(--dock-offset,0px)))] flex-col overflow-hidden rounded-[var(--radius-md)] border border-line bg-surface shadow-[0_30px_80px_-30px_hsl(var(--shadow-color)/0.55)] sm:inset-x-auto sm:right-4 sm:w-[400px] lg:bottom-[calc(96px+var(--dock-offset,0px))] lg:right-6"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 id={titleId} className="font-display text-base font-bold text-ink">
            {showAi ? "Prixa AI — Business Growth Assistant" : "Prixa Guide"}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-2">
            <Icon name="info" size={13} />
            {showAi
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
      {showAi ? (
        <AiChat onFallback={fallBack} />
      ) : (
        <>
          {aiEnabled && fellBack && (
            <p role="status" className="border-b border-line bg-bg-2 px-5 py-2.5 text-sm text-ink-2">
              Our AI assistant is resting for now, so here are our quick guided questions instead.
            </p>
          )}
          <GuidedChat />
        </>
      )}
    </motion.div>
  );
}
