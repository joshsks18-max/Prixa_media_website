# Prixa Media — Implementation Plan

Source of truth for requirements: the owner's master specification (sections 1–48), summarised in `CLAUDE.md`.
This plan records how the specification is implemented, what is still missing, and which external
dependencies the owner must supply.

## 1. Inspection results (2026-12-10)

| Item | Finding | Consequence |
| --- | --- | --- |
| Existing project directory | None. Greenfield. | Scaffolded with `create-next-app@16.5.1`. |
| Official logo / brand assets | Not supplied. | Temporary text wordmark (`components/layout/Logo.tsx`), clearly marked as a placeholder. Light/dark variants supported via `config/brand.ts`. Favicon is a placeholder monogram. |
| Git repository | None attached. | Local git; owner asked to create `prixa-media-website` (private). |
| Supabase project | None. | Migrations are version-controlled and tested against a local PostgreSQL 16 with a stubbed `auth` schema. Site runs without Supabase; lead capture reports "not configured" instead of faking success. |
| Credentials (Anthropic, Resend, WhatsApp, GA4, Meta Pixel, Turnstile) | None. | All integrations behind feature flags, **off by default**. |

## 2. Technology decisions

| Concern | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js 16.5 App Router, React 19.3, TypeScript strict | Cache Components + Partial Prefetching enabled (framework default). `proxy.ts` replaces middleware in Next 16. |
| Styling | Tailwind CSS v4 + CSS custom-property design tokens | Tokens in `app/globals.css`; light/dark via `data-theme` on `<html>`. |
| Fonts | `next/font/google` Manrope (display) + Inter (body) | Self-hosted at build time by Next. |
| 3D | three, @react-three/fiber, @react-three/drei | Lazy-loaded client island; procedural lighting (no HDR downloads). |
| Animation | GSAP + ScrollTrigger (scroll sequences), Motion (component interactions) | No scroll hijacking; reduced-motion respected. |
| Database / Auth | Supabase Postgres + Supabase Auth via `@supabase/ssr` | RLS on every table; admin check via `public.is_admin()`. |
| Validation | Zod 4 | Shared schemas client + server. |
| Phone numbers | libphonenumber-js | Normalised to E.164, default region IN. |
| Blog rendering | marked + sanitize-html (server only) | Markdown stored; HTML sanitised on render. |
| AI | @anthropic-ai/sdk, server-side only | Disabled by default; model via `ANTHROPIC_MODEL`. |
| Email | Resend REST API via `fetch` | No SDK dependency; disabled by default. |
| WhatsApp | Meta WhatsApp Cloud API via `fetch` | Disabled by default; webhook signature verification. |
| Spam | Honeypot + minimum fill time + optional Cloudflare Turnstile (free) + rate limits | |
| Tests | Vitest (unit/integration), Playwright (e2e), SQL tests on local Postgres | |

## 3. Route architecture

Public (statically prerendered where possible):

| Route | Purpose |
| --- | --- |
| `/` | Home: hero + 3D ecosystem, problems, services, growth method, why Prixa, FAQ, final CTA |
| `/services` | Overview of the four services, integrated approach, onboarding, FAQ |
| `/services/personal-branding` | 10 offerings |
| `/services/digital-marketing` | 10 offerings |
| `/services/web-development` | 10 offerings |
| `/services/business-automation` | 10 offerings |
| `/about` | Story, mission, vision, values, philosophy, onboarding |
| `/enquiry` | Enquiry form |
| `/thank-you` | Confirmation (noindex) |
| `/insights` | Blog index: featured, grid, category filter, search, pagination |
| `/insights/[slug]` | Article |
| `/privacy-policy`, `/terms` | Legal drafts (flagged for owner review) |
| `not-found` | Custom 404 |

Admin (dynamic, noindex, server-enforced auth):

`/admin/login`, `/admin`, `/admin/leads`, `/admin/leads/[id]`, `/admin/pipeline`, `/admin/blog`, `/admin/blog/[id]` (`new` creates), `/admin/settings`.

API route handlers:

| Route | Purpose |
| --- | --- |
| `POST /api/enquiry` | Validated public enquiry submission |
| `POST /api/chat` | Prixa AI (returns 503 when disabled) |
| `GET/POST /api/whatsapp/webhook` | Meta verification + delivery status callbacks (signature verified) |
| `GET /api/cron/process-jobs` | Outbox worker + follow-up scheduling + owner reminders (requires `CRON_SECRET`) |
| `GET /api/unsubscribe` | Signed one-click marketing unsubscribe |
| `GET /api/admin/leads/export` | CSV export (owner only) |
| `sitemap.xml`, `robots.txt`, `opengraph-image` | SEO |

## 4. Database schema (Supabase Postgres)

Migrations live in `supabase/migrations/`. Summary:

- `admin_profiles(id uuid pk → auth.users, email, display_name, created_at)` — membership == admin.
- `leads(id, reference, full_name, business_name, phone_e164, phone_raw, email, services text[], challenges, status lead_status, source, utm_* , referrer, landing_page, idempotency_key unique, ip_hash, user_agent, follow_up_at, last_contacted_at, archived_at, automation_paused, marketing_email_consent, whatsapp_consent, unsubscribed_at, created_at, updated_at)`
- `lead_notes(id, lead_id, body, author_id, created_at)`
- `lead_status_history(id, lead_id, from_status, to_status, changed_by, created_at)` — written by trigger.
- `follow_up_reminders(id, lead_id, due_at, note, completed_at, notified_at, created_by)`
- `communication_jobs(id, lead_id, channel, kind, status, scheduled_for, attempts, max_attempts, last_error, idempotency_key unique, provider_message_id, payload jsonb, sent_at)` — the outbox.
- `communication_logs(id, lead_id, job_id, channel, direction, status, provider_message_id, detail, created_at)`
- `consent_records(id, lead_id, consent_type, granted, wording, source, ip_hash, created_at)` — append-only evidence.
- `blog_categories(id, slug, name, description)` — seeded with the five categories.
- `blog_posts(id, slug unique, title, excerpt, content_md, cover_image_url, cover_image_alt, category_id, status draft|published, featured, seo_title, seo_description, published_at, author_id, created_at, updated_at)`
- `chatbot_sessions(id, session_hash, message_count, input_tokens, output_tokens, lead_id, consent_given, created_at, updated_at)` — counts only, no transcripts.
- `site_settings(key pk, value jsonb, updated_at)` — automation toggles controlled from `/admin/settings`.
- `audit_logs(id, actor_id, action, entity, entity_id, metadata, created_at)`
- `rate_limit_events(id, bucket, key_hash, created_at)` — cross-instance rate limiting.

RLS: enabled on every table. Only `blog_categories` and `blog_posts where status='published' and published_at <= now()` are readable by `anon`. Everything else requires `public.is_admin()`. Public enquiries are inserted by the server with the service-role key after validation (the browser never writes directly).

## 5. Phases

| Phase | Scope | Exit criteria |
| --- | --- | --- |
| 1 | Foundation, tokens, fonts, theme switcher (no flash), config, layout shell, UI primitives | typecheck + lint + build |
| 2 | Header, mobile drawer, footer, homepage sections, 3D hero with fallbacks, contact dock | build, visual check |
| 3 | Services overview + 4 service pages (40 offerings), About, Enquiry UI, Thank-you, Insights UI, legal drafts, 404 | build |
| 4 | Migrations, RLS, Supabase clients, admin auth, enquiry API with validation/rate limiting/idempotency | SQL tests + unit tests |
| 5 | CRM dashboard, leads list/detail, notes, reminders, Kanban, CSV, blog CMS | build + tests |
| 6 | Outbox worker, Resend email, WhatsApp Cloud API + webhook, follow-ups, Prixa AI chatbot + non-AI fallback | unit tests with mocked providers (no real calls) |
| 7 | Metadata, sitemap, robots, JSON-LD, consent-aware GA4/Meta Pixel, a11y pass, CSP, perf | Lighthouse/axe run locally |
| 8 | Unit/e2e tests, docs, deployment guide, cost guide, owner guide | all green |

## 6. Missing credentials and external dependencies (owner actions)

1. Official logo files (SVG preferred; light + dark variants).
2. Supabase project (free) → URL, anon key, service-role key; run migrations; create the owner user; disable sign-ups.
3. Hosting choice (see §7).
4. Resend account + verified sending domain on `prixamedia.digital` (DNS records).
5. Meta Business verification, WhatsApp Business Account, phone number registration, approved utility template — and approval of per-message charges.
6. Anthropic API key + approved monthly spend cap.
7. GA4 measurement ID / Meta Pixel ID (optional).
8. Cloudflare Turnstile site + secret key (free, optional but recommended).
9. Real social media profile URLs.
10. Legal review of privacy policy and terms.

## 7. Free-tier limitations (verified 2026-12-10)

- **Vercel Hobby**: Vercel Terms §4 — "You shall only use the Services under a Hobby plan for your personal or non-commercial use." A business website is commercial, so production on Vercel needs **Pro (US$20/month per seat)**. Free, commercially-permitted alternative: **Netlify Free** (Netlify: "On the Free plan, you can deploy commercial projects"; the site is suspended rather than billed if limits are exceeded). Cloudflare Workers Free (100k requests/day, 10 ms CPU/request) is a second option but the CPU cap is tight for SSR. Owner approval needed before deploy.
- **Supabase Free**: 500 MB database; projects pause after ~7 days without database activity (scheduled job pings keep it active).
- **Resend Free**: 3,000 emails/month, 100/day.
- **WhatsApp Cloud API**: no free monthly quota. Per-message pricing; utility templates outside a 24-hour customer-service window are charged. Requires approval.
- **Anthropic API**: pay-per-token, no free tier. Requires approval.
- **Cloudflare Turnstile**: free.
- **GA4 / Meta Pixel**: free.
