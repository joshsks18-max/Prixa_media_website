"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { brand, whatsappHref } from "@/config/brand";
import { consultationCta } from "@/config/navigation";
import { Icon, WhatsAppGlyph } from "@/components/ui/Icon";
import { track } from "@/lib/analytics/events";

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
export function ContactDock({ aiEnabled }: { aiEnabled: boolean }) {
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

  const openChat = () => {
    setChatOpen(true);
    track("chatbot_open", { mode: aiEnabled ? "ai" : "guide" });
  };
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
        <button
          type="button"
          onClick={openChat}
          aria-haspopup="dialog"
          aria-expanded={chatOpen}
          className="group inline-flex h-14 items-center gap-2.5 rounded-full bg-primary pl-4 pr-5 font-semibold text-on-primary shadow-[0_16px_40px_-16px_var(--primary)] transition-colors hover:bg-primary-hover"
        >
          <Icon name="chat" size={20} />
          <span>{aiEnabled ? "Ask Prixa AI" : "Find the right service"}</span>
          <span className="sr-only">{assistantLabel}</span>
        </button>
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
              className="inline-flex size-12 items-center justify-center rounded-full border border-line text-ink"
            >
              <Icon name="chat" size={20} />
            </button>
          </div>
        </div>
      </div>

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
