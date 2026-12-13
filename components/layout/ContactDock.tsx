"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { brand, whatsappHref } from "@/config/brand";
import { consultationCta } from "@/config/navigation";
import { Icon, WhatsAppGlyph } from "@/components/ui/Icon";
import { track } from "@/lib/analytics/events";
import { AssistantRobot } from "@/components/chatbot/AssistantRobot";

const ChatWidget = dynamic(
  () => import("@/components/chatbot/ChatWidget").then((m) => m.ChatWidget),
  {
    ssr: false,
  },
);

/**
 * Global contact features in one component so nothing overlaps:
 * - Desktop: floating cluster bottom-right (assistant, WhatsApp, call, email).
 * - Mobile: one sticky bottom bar (consultation CTA, WhatsApp, call, assistant).
 * The chat panel opens above whichever control launched it.
 * When the host adds a "Powered by" badge in the bottom-right corner (Netlify's free plan does),
 * everything moves up so the badge never covers our buttons. See useHostBadgeOffset.
 */
export function ContactDock({ aiEnabled: builtWithAi }: { aiEnabled: boolean }) {
  const aiEnabled = useAiEnabled(builtWithAi);
  const pathname = usePathname() || "/";
  const [chatOpen, setChatOpen] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const typing = useTypingInField();
  const hideCta =
    pathname.startsWith("/enquiry") || pathname.startsWith("/thank-you");
  useHostBadgeOffset();

  useEffect(() => {
    const onScroll = () => setShowBar(window.scrollY > 320);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { fresh, greeting, dismissGreeting, markOpened } = useLauncherAttention();
  const openChat = () => {
    setChatOpen(true);
    markOpened();
    track("chatbot_open", { mode: aiEnabled ? "ai" : "guide" });
  };
  const greetingText = aiEnabled
    ? "Hi, I'm Prixa AI. Tell me about your business and I'll suggest where to start."
    : "Not sure which service fits? Answer three quick questions.";
  const assistantLabel = aiEnabled
    ? "Open Prixa AI assistant"
    : "Open service guide";

  return (
    <>
      {/* Desktop cluster */}
      <div
        className="fixed bottom-[calc(24px+var(--dock-offset,0px))] right-6 z-40 hidden flex-col items-end gap-3 lg:flex"
        aria-label="Contact options"
      >
        {/* While the panel is open these sit behind it, and the panel has its own contact options. */}
        {!chatOpen && (
          <>
            <FloatingLink
              href={brand.email.href}
              label={`Email ${brand.email.address}`}
              onClick={() => track("email_click", { location: "dock" })}
            >
              <Icon name="mail" size={19} />
            </FloatingLink>
            <FloatingLink
              href={brand.phone.href}
              label={`Call ${brand.phone.display}`}
              onClick={() => track("phone_click", { location: "dock" })}
            >
              <Icon name="phone" size={19} />
            </FloatingLink>
            <FloatingLink
              href={whatsappHref()}
              external
              label="Chat with Prixa Media on WhatsApp"
              className="border-transparent bg-[#1f7a4a] text-white hover:bg-[#186a3f]"
              onClick={() => track("whatsapp_click", { location: "dock" })}
            >
              <WhatsAppGlyph size={22} />
            </FloatingLink>
          </>
        )}
        <div className="relative">
          {greeting && !chatOpen && (
            <Greeting text={greetingText} onOpen={openChat} onDismiss={dismissGreeting} className="absolute bottom-1/2 right-full mr-3 w-64 translate-y-1/2" />
          )}
          <button
            type="button"
            onClick={openChat}
            aria-haspopup="dialog"
            aria-expanded={chatOpen}
            className={`assistant-launcher group relative inline-flex h-14 items-center gap-2.5 rounded-full border border-[#ff7a00]/50 bg-[#0e1424] pl-1.5 pr-5 font-semibold text-white shadow-[0_16px_40px_-16px_rgba(255,122,0,0.75)] transition-[background-color,transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-[#ff7a00] hover:bg-[#161e33] hover:shadow-[0_20px_44px_-14px_rgba(255,122,0,0.8)] focus-visible:outline-[#ff7a00] ${fresh ? "assistant-ping" : ""}`}
          >
            <AssistantRobot size={44} />
            <span>{aiEnabled ? "Ask Prixa AI" : "Find the right service"}</span>
            <span className="sr-only">{assistantLabel}</span>
          </button>
        </div>
      </div>

      {/* Mobile sticky bar */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 px-3 pt-2.5 backdrop-blur-md transition-transform duration-300 lg:hidden ${
          (showBar || hideCta) && !typing ? "translate-y-0" : "translate-y-full"
        }`}
        style={{ paddingBottom:
            "calc(max(10px, env(safe-area-inset-bottom)) + var(--dock-offset, 0px))" }}
        inert={!(showBar || hideCta) || typing || undefined}
      >
        <div className="mx-auto flex max-w-xl items-center gap-2">
          {!hideCta && (
            <Link
              href={consultationCta.href}
              onClick={() =>
                track("consultation_cta_click", { location: "mobile_bar" })
              }
              className="inline-flex h-12 min-w-0 flex-1 items-center justify-center rounded-full bg-primary px-4 text-[0.9375rem] font-semibold text-on-primary"
            >
              <span className="truncate">
                <span className="min-[360px]:hidden">{consultationCta.tinyLabel}</span>
                <span className="hidden min-[360px]:inline min-[420px]:hidden">{consultationCta.shortLabel}</span>
                <span className="hidden min-[420px]:inline">{consultationCta.label}</span>
              </span>
            </Link>
          )}
          <div
            className={`flex gap-2 ${hideCta ? "w-full justify-center" : ""}`}
          >
            <BarIcon
              href={whatsappHref()}
              external
              label="WhatsApp"
              onClick={() =>
                track("whatsapp_click", { location: "mobile_bar" })
              }
            >
              <WhatsAppGlyph size={21} />
            </BarIcon>
            <BarIcon
              href={brand.phone.href}
              label="Call"
              onClick={() => track("phone_click", { location: "mobile_bar" })}
            >
              <Icon name="phone" size={20} />
            </BarIcon>
            <button
              type="button"
              onClick={openChat}
              aria-label={assistantLabel}
              aria-haspopup="dialog"
              aria-expanded={chatOpen}
              className={`assistant-launcher relative inline-flex size-12 items-center justify-center rounded-full border border-[#ff7a00]/60 bg-[#0e1424] shadow-[0_8px_22px_-12px_rgba(255,122,0,0.8)] ${fresh ? "assistant-ping" : ""}`}
            >
              <AssistantRobot size={42} />
            </button>
          </div>
        </div>
      </div>

      {greeting && !chatOpen && showBar && !typing && (
        <Greeting
          text={greetingText}
          onOpen={openChat}
          onDismiss={dismissGreeting}
          className="fixed bottom-[calc(80px+max(0px,env(safe-area-inset-bottom))+var(--dock-offset,0px))] right-3 z-40 w-[min(17rem,calc(100vw-24px))] lg:hidden"
        />
      )}

      {chatOpen && (
        <ChatWidget aiEnabled={aiEnabled} onClose={() => setChatOpen(false)} />
      )}
    </>
  );
}

function FloatingLink({
  href,
  label,
  external,
  className = "",
  children,
  onClick,
}: {
  href: string;
  label: string;
  external?: boolean;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      onClick={onClick}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`inline-flex size-12 items-center justify-center rounded-full border shadow-[0_10px_30px_-18px_hsl(var(--shadow-color)/0.6)] transition-colors ${
        className ||
        "border-line bg-surface text-ink hover:border-primary hover:text-primary"
      }`}
    >
      {children}
    </a>
  );
}

function BarIcon({
  href,
  label,
  external,
  children,
  onClick,
}: {
  href: string;
  label: string;
  external?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <a
      href={href}
      aria-label={label}
      onClick={onClick}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex size-12 items-center justify-center rounded-full border border-line text-ink"
    >
      {children}
    </a>
  );
}

const SEEN_KEY = "prixa-chat-seen";
const GREETED_KEY = "prixa-chat-greeted";

/**
 * Draws a little attention to the assistant without nagging:
 * - `fresh`: a soft ping ring around the launcher until the visitor first opens the chat (per browser tab session).
 * - `greeting`: one short speech bubble, once per session, a few seconds after arriving; it hides itself after
 *   12 seconds, or when dismissed or the chat is opened.
 */
function useLauncherAttention() {
  const [fresh, setFresh] = useState(false);
  const [greeting, setGreeting] = useState(false);
  useEffect(() => {
    let seen = false;
    let greeted = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      greeted = sessionStorage.getItem(GREETED_KEY) === "1";
    } catch {
      /* storage blocked: behave as a first visit */
    }
    // Read after hydration, so the server and browser render the same first frame.
    const frame = window.requestAnimationFrame(() => setFresh(!seen));
    if (seen || greeted) return () => window.cancelAnimationFrame(frame);
    const show = window.setTimeout(() => {
      setGreeting(true);
      try {
        sessionStorage.setItem(GREETED_KEY, "1");
      } catch {
        /* ignore */
      }
    }, 6000);
    const hide = window.setTimeout(() => setGreeting(false), 18000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, []);
  const markOpened = () => {
    setFresh(false);
    setGreeting(false);
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* ignore */
    }
  };
  return { fresh, greeting, dismissGreeting: () => setGreeting(false), markOpened };
}

function Greeting({ text, onOpen, onDismiss, className = "" }: { text: string; onOpen: () => void; onDismiss: () => void; className?: string }) {
  return (
    <div role="status" className={`greeting-in ${className}`}>
      <div className="relative flex items-start gap-2 rounded-[var(--radius-md)] border border-line bg-surface py-2.5 pl-3.5 pr-2 text-sm text-ink shadow-[0_18px_40px_-20px_hsl(var(--shadow-color)/0.6)]">
        <button type="button" onClick={onOpen} className="flex-1 text-left leading-snug">
          {text}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="-my-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-bg-2 hover:text-ink"
        >
          <Icon name="close" size={14} />
        </button>
      </div>
    </div>
  );
}

/**
 * True while a text field has focus on a touch screen. The mobile bar then slides
 * away so it doesn't sit on top of the keyboard and cover the field being typed in.
 */
function useTypingInField() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.matches("textarea, select, [contenteditable=true]") || (el.matches("input") && !/^(checkbox|radio|button|submit|reset|range|color|file)$/.test((el as HTMLInputElement).type)));
    const onIn = (e: FocusEvent) => setTyping(isField(e.target));
    const onOut = () => setTyping(false);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);
  return typing;
}

/** Height that clears a host badge pinned to the bottom-right corner (the badge is about 56px tall with its margin). */
const HOST_BADGE_OFFSET = "64px";
const HOST_BADGE_SELECTOR = "#nl-badge-frame, #nl-hud-frame";

/**
 * Netlify's free plan injects a "Powered by Netlify" badge (an iframe) in the bottom-right corner on top
 * of everything. We can't move it, so we move our own controls up while it is on the page. Visitors can
 * hide the badge, and the owner may be able to turn it off in Netlify; then the offset goes back to 0.
 */
function useHostBadgeOffset() {
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const present = Boolean(document.querySelector(HOST_BADGE_SELECTOR));
      root.style.setProperty("--dock-offset", present ? HOST_BADGE_OFFSET : "0px");
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true });
    return () => {
      observer.disconnect();
      root.style.removeProperty("--dock-offset");
    };
  }, []);
}

/**
 * The page may have been built before the AI setting was switched on (or off) in the host's settings.
 * Ask the server once on load so the launcher matches what the chat API will actually do.
 */
function useAiEnabled(builtWithAi: boolean) {
  const [enabled, setEnabled] = useState(builtWithAi);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/chat", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { ai?: unknown } | null) => {
        if (!cancelled && d && typeof d.ai === "boolean") setEnabled(d.ai);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return enabled;
}
