"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { primaryNav, consultationCta } from "@/config/navigation";
import { services } from "@/config/services";
import { brand, whatsappHref } from "@/config/brand";
import { Logo } from "./Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { ButtonLink } from "@/components/ui/Button";
import { Icon, WhatsAppGlyph } from "@/components/ui/Icon";
import { ServiceMark } from "@/components/sections/ServiceMark";
import { track } from "@/lib/analytics/events";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header() {
  const pathname = usePathname() || "/";
  const [compact, setCompact] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the drawer on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setDrawerOpen(false);
  }

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300 ${
        compact
          ? "border-line bg-bg/88 backdrop-blur-md supports-[backdrop-filter]:bg-bg/78"
          : "border-transparent bg-bg"
      }`}
    >
      <div
        className={`container-x flex items-center justify-between gap-6 transition-[height] duration-300 ${
          compact ? "h-16" : "h-[76px]"
        }`}
      >
        <Logo />

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {primaryNav.map((item) =>
              "children" in item ? (
                <li key={item.href}>
                  <ServicesMenu active={isActive(pathname, item.href)} pathname={pathname} />
                </li>
              ) : (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(pathname, item.href) ? "page" : undefined}
                    className="relative rounded-full px-3.5 py-2 text-[0.9375rem] font-medium text-ink-2 transition-colors hover:text-ink aria-[current=page]:text-ink"
                  >
                    {item.label}
                    {isActive(pathname, item.href) && (
                      <span aria-hidden className="absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full bg-primary" />
                    )}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <span className="hidden sm:block">
            <ButtonLink
              href={consultationCta.href}
              size="md"
              onClick={() => track("consultation_cta_click", { location: "header" })}
            >
              {consultationCta.label}
            </ButtonLink>
          </span>
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-full border border-line text-ink lg:hidden"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav"
            onClick={() => setDrawerOpen(true)}
          >
            <Icon name="menu" />
          </button>
        </div>
      </div>
      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} pathname={pathname} />
    </header>
  );
}

function ServicesMenu({ active, pathname }: { active: boolean; pathname: string }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const reduce = useReducedMotion();

  const close = useCallback((focusButton = false) => {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close(true);
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, close]);

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <div
      ref={wrapRef}
      className="relative"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        window.clearTimeout(closeTimer.current);
        setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        closeTimer.current = window.setTimeout(() => setOpen(false), 140);
      }}
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <div className="flex items-center">
        <Link
          href="/services"
          aria-current={pathname === "/services" ? "page" : undefined}
          className={`relative rounded-l-full py-2 pl-3.5 pr-1 text-[0.9375rem] font-medium transition-colors hover:text-ink ${
            active ? "text-ink" : "text-ink-2"
          }`}
        >
          Services
          {active && <span aria-hidden className="absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full bg-primary" />}
        </Link>
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label="Show services"
          onClick={() => setOpen((v) => !v)}
          className="rounded-full p-1.5 text-ink-2 hover:text-ink"
        >
          <Icon name="chevron-down" size={16} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: 4 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-1/2 top-full z-50 mt-3 w-[640px] -translate-x-1/2 rounded-[var(--radius-md)] border border-line bg-surface p-3 shadow-[0_24px_60px_-28px_hsl(var(--shadow-color)/0.45)]"
          >
            <ul className="grid grid-cols-2 gap-1">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={s.href}
                    aria-current={pathname === s.href ? "page" : undefined}
                    className="group flex gap-3.5 rounded-[var(--radius-sm)] p-3.5 transition-colors hover:bg-bg-2 aria-[current=page]:bg-accent-bg"
                  >
                    <ServiceMark motif={s.motif} className="mt-0.5 size-10 shrink-0" />
                    <span>
                      <span className="block font-display font-bold text-ink group-hover:text-primary">{s.name}</span>
                      <span className="mt-1 block text-sm leading-snug text-ink-2">{s.summary}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center justify-between rounded-[var(--radius-sm)] bg-bg-2 px-4 py-3 text-sm">
              <span className="text-ink-2">Not sure which fits? We will help you decide.</span>
              <Link href="/services" className="font-semibold text-primary hover:underline">
                See how they work together
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MobileDrawer({ open, onClose, pathname }: { open: boolean; onClose: () => void; pathname: string }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    const focusables = () =>
      Array.from(
        panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [],
      );
    window.requestAnimationFrame(() => focusables()[0]?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      if (e.key === "Tab") {
        const items = focusables();
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <motion.div
            className="absolute inset-0 bg-[#080d19]/45"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduce ? undefined : { opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            ref={panelRef}
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            initial={reduce ? false : { x: "100%" }}
            animate={{ x: 0 }}
            exit={reduce ? undefined : { x: "100%" }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col overflow-y-auto bg-bg shadow-2xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <Logo />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="inline-flex size-10 items-center justify-center rounded-full border border-line"
              >
                <Icon name="close" />
              </button>
            </div>
            <nav aria-label="Mobile" className="flex-1 px-5 py-6">
              <ul className="space-y-1">
                {primaryNav.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={pathname === item.href ? "page" : undefined}
                      className={`flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-3 font-display text-xl font-bold ${
                        isActive(pathname, item.href) ? "text-primary" : "text-ink"
                      }`}
                    >
                      {item.label}
                    </Link>
                    {"children" in item && (
                      <ul className="mb-2 ml-3 border-l border-line pl-3">
                        {item.children.map((c) => (
                          <li key={c.href}>
                            <Link
                              href={c.href}
                              aria-current={pathname === c.href ? "page" : undefined}
                              className="block rounded-md px-3 py-2.5 text-[0.9375rem] font-medium text-ink-2 aria-[current=page]:text-primary"
                            >
                              {c.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
            <div className="space-y-3 border-t border-line px-5 py-6">
              <ButtonLink href={consultationCta.href} size="lg" className="w-full" icon="arrow-right">
                {consultationCta.label}
              </ButtonLink>
              <div className="grid grid-cols-2 gap-3">
                <a
                  href={whatsappHref()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track("whatsapp_click", { location: "mobile_menu" })}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold"
                >
                  <WhatsAppGlyph size={18} /> WhatsApp
                </a>
                <a
                  href={brand.phone.href}
                  onClick={() => track("phone_click", { location: "mobile_menu" })}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold"
                >
                  <Icon name="phone" size={18} /> Call us
                </a>
              </div>
              <p className="pt-1 text-center text-sm text-ink-2">{brand.hours.label}</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
