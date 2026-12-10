# Architecture

## Overview

A single Next.js 16.5 App Router application (React 19, TypeScript strict, Tailwind v4) backed by Supabase (Postgres + Auth + Storage). The public site is mostly prerendered; the CRM is rendered per request behind Supabase Auth. All optional providers are called only from the server.

```
Browser ──► Next.js (host)
             ├─ public pages (static / partial prerender, "use cache" for blog data)
             ├─ /api/enquiry ──► Supabase RPC submit_enquiry (lead + consents + queued messages, one transaction)
             ├─ /api/chat ─────► Anthropic (only if ENABLE_AI_CHATBOT and key set)
             ├─ /api/cron/process-jobs ─► outbox worker ─► Resend / WhatsApp Cloud API
             ├─ /api/webhooks/whatsapp ◄─ Meta (signed)
             ├─ /api/unsubscribe (signed links, RFC 8058 one-click)
             └─ /admin/* ─► Supabase with the owner's session (RLS enforced)
```

## Key decisions

- **Cache Components on.** Request-time APIs (`cookies`, `headers`, `searchParams`) are inside `<Suspense>`. Admin layouts set `instant = false`. Blog reads use `"use cache"` with `cacheTag("blog")`; publishing calls `updateTag` so changes appear immediately.
- **`proxy.ts`** refreshes the Supabase session for `/admin` and `/api/admin`, redirects signed-out users to `/admin/login`, and adds `X-Robots-Tag: noindex`.
- **Admin checks everywhere.** `lib/auth/require-admin.ts` is called by every admin page, server action and admin API route; the database repeats the check with RLS (`public.is_admin()` reads `admin_profiles`). There is no public sign-up.
- **Three Supabase clients.** `server.ts` (owner session, RLS applies), `public.ts` (anon, published blog only), `admin.ts` (service role, server only: enquiry insert, worker, webhooks).
- **Leads are never lost.** The enquiry API validates, rate limits and stores the lead, consent records and any queued messages in one `submit_enquiry` call. Success is shown only after the database confirms. A repeat submission with the same idempotency key returns the same reference.
- **Outbox for messages.** Messages are rows in `communication_jobs`. The worker claims due jobs (`claim_due_jobs`, `FOR UPDATE SKIP LOCKED`), re-checks flags, settings, consent and lead status at send time (`lib/comm/decide.ts`), retries with exponential backoff and logs every attempt in `communication_logs`. Follow-ups stop once a lead is contacted, replies, unsubscribes, is paused or archived.
- **Feature flags** (`lib/server-env.ts` → `flags()`): a provider is on only when its `ENABLE_` flag is true and its credentials exist. `PRIXA_DISABLE_PROVIDERS=true` or `NODE_ENV=test` forces every provider off.
- **Content in config.** All copy lives in `config/*.ts`; components never duplicate it.

## Database (supabase/migrations)

| Table | Purpose |
| --- | --- |
| `admin_profiles` | The owner account(s) allowed into the CRM |
| `leads` | Enquiries, status, reference (`PM-1001`…), consents, UTM, follow-up date, archive/unsubscribe flags |
| `lead_notes`, `lead_status_history`, `follow_up_reminders` | CRM activity |
| `consent_records` | Exact consent wording the person agreed to, with time |
| `communication_jobs`, `communication_logs` | Message outbox and delivery log |
| `blog_categories`, `blog_posts` | Insights CMS (Markdown, sanitised on render) |
| `chatbot_sessions` | Usage counts only (no conversation text) |
| `site_settings` | Owner automation switches |
| `audit_logs` | Admin actions |
| `rate_limit_events` | Hashed-IP rate limiting shared across server instances |

RLS is enabled on every table. Anonymous users can read published posts and categories only; they cannot read or write leads directly (enquiries go through the server). Storage bucket `blog-images` is publicly readable, admin-writable.

## Security

- Security headers and CSP in `config/security-headers.ts`.
- Same-origin checks on public POST endpoints, body size limits, honeypot and minimum fill time on the form, in-memory plus database rate limits, optional Turnstile.
- Login: failed-attempt limits per IP and per email; non-admin accounts are signed out.
- CSV export neutralises spreadsheet formulas.
- Markdown is rendered through a strict sanitize-html allow-list; images must be https.
- WhatsApp webhooks verify Meta's `X-Hub-Signature-256`; unsubscribe links are HMAC-signed.
- Analytics parameters pass an allow-list and drop anything that looks like an email or phone number.
