@AGENTS.md

# Prixa Media — project conventions

Premium agency website + private CRM for **Prixa Media** ("We Decode. You Grow."), Chennai, Tamil Nadu.
Full requirements: the owner's master spec (summarised below). Plan: `docs/PROJECT_PLAN.md`. Progress: `docs/PROGRESS.md`.

## Non-negotiable business rules

- Never invent testimonials, client logos, case studies, statistics, awards, years of experience, team names/size, prices, ratings, reviews or a street address.
- Never promise guaranteed revenue, leads, rankings, ROAS or growth percentages.
- No public prices or packages. Pricing is a custom quotation after the free 15-minute consultation.
- Contact: +91 9843757270 (phone + WhatsApp), joshsks18@gmail.com, Mon–Sat 9 AM–6 PM IST, response within one business hour.
- All consultation CTAs go to `/enquiry`.
- Four services always get equal prominence: Personal Branding, Digital Marketing, Web Development, Business Automation (10 offerings each, 40 total — see `config/services.ts`).
- Logo: official logo not yet supplied. `components/layout/Logo.tsx` renders a **placeholder** text wordmark. Do not redesign the official logo when it arrives; drop files in `public/logos/` and update `config/brand.ts`.
- Social links live in `config/brand.ts` and stay hidden until real URLs are supplied.
- Zero budget: never enable paid services, deploy publicly, or make paid API calls (Anthropic, WhatsApp, Resend) without owner approval. Tests must never call real providers.
- Do not present mocked backends as working. If Supabase is not configured, the enquiry API returns a clear 503 and the UI offers WhatsApp/phone.

## Code conventions

- Next.js 16.5 App Router with **Cache Components** on. Read `node_modules/next/dist/docs/` before using unfamiliar APIs. Request-time APIs (`cookies`, `headers`, `searchParams`) must be inside `<Suspense>`; admin layouts set `export const instant = false`.
- `proxy.ts` (not middleware) refreshes the Supabase session for `/admin`.
- Centralised content: `config/brand.ts`, `config/navigation.ts`, `config/services.ts`, `config/faq.ts`, `config/content.ts`. Never duplicate copy in components.
- Feature flags: `lib/env.ts` (`flags`). Server env is validated with Zod; server-only secrets never use `NEXT_PUBLIC_`.
- Validation schemas in `lib/validation/` shared by client and server.
- Supabase: `lib/supabase/server.ts` (user-scoped, RLS applies), `lib/supabase/admin.ts` (service role, server-only, used only for public enquiry insert, cron and webhooks). Admin checks: `lib/auth/require-admin.ts` on every admin page, server action and admin route.
- Styling: Tailwind v4 utilities + tokens in `app/globals.css` (`--color-*`). Use `data-theme="dark"` for dark mode. No emoji icons; icons are inline SVG in `components/ui/Icon.tsx`.
- Colours follow 60-30-10: royal blue page (60), tangerine `band` sections (30), cream `paper` cards (10). Put `band` or `paper` on an area and the tokens inside adjust; use `bg-accent` for buttons and markers. The owner wants colour changes only: recolour existing sections and cards, never change layout, spacing or shapes to reach the ratio. The CRM keeps its own white/blue tokens (`.crm`).
- Accessibility: WCAG 2.2 AA. Statuses never by colour alone. Respect `prefers-reduced-motion`.
- Analytics: `lib/analytics/` — never send names, phones, emails or challenge text.

## Commands

```bash
npm run dev          # local dev
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm test             # vitest unit + integration
npm run test:db      # SQL migration + RLS tests on a throwaway local Postgres
npm run test:e2e     # Playwright (needs `npx playwright install chromium`)
npm run build        # production build
```

At the end of each phase: tests, typecheck, lint, build, then update `docs/PROGRESS.md`.
