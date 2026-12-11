# Testing

No test ever calls a real provider. `PRIXA_DISABLE_PROVIDERS=true` (set by the unit-test config and the local stack) turns every provider off, and the provider code is exercised with mocks.

## Unit tests — `npm test`

Vitest, Node environment, `tests/unit/`. Covers enquiry validation and phone normalising, the enquiry handler with a mocked database (success, duplicate, failure never reported as success, 503 when not configured, cross-site, size, honeypot, speed and rate limits), IST business hours and the one-hour response window, message planning and send-time decisions, unsubscribe and WhatsApp signatures, Markdown sanitising, CSV formula protection, analytics privacy, rate limiting, CRM filters, chat request validation and content rules (4 services × 10 offerings, hidden empty social links).

## Database tests — `npm run test:db`

`scripts/test-db.sh` starts a throwaway PostgreSQL 16, stubs the Supabase `auth` schema, applies every migration and runs SQL tests for RLS and the enquiry functions. Needs PostgreSQL 16 binaries (`/usr/lib/postgresql/16/bin`).

## End-to-end tests — `npm run test:e2e`

Playwright, `tests/e2e/`. Runs against `next start` on port 3100 (build first).

- `public.spec.ts` (desktop and mobile): every public page has one h1 and no sideways scroll, custom 404, every consultation CTA goes to `/enquiry`, no prices or guarantees, form errors and focus, the exclusive service options, dark mode persists, `/admin` requires sign-in.
- `crm.spec.ts` (desktop, needs a database): enquiry through the form to a thank-you page with the reference, then an empty form and a second enquiry, wrong password refused, search, lead status, notes and contact log, pipeline move, CSV export, writing and publishing a post that then appears on Insights with no scripts.

### Local Supabase-compatible stack

For the CRM tests without a cloud project, `scripts/local-stack/start.sh` downloads and runs real PostgREST and Supabase Auth (GoTrue) binaries over a local Postgres, plus a small gateway on `127.0.0.1:54321` that mimics the Supabase URL layout. It applies the migrations, creates a local admin (`owner@example.com` / `local-admin-password`) and writes `scripts/local-stack/.cache/env.sh`.

```bash
bash scripts/local-stack/start.sh
set -a; . scripts/local-stack/.cache/env.sh; set +a
npm run build
E2E_ADMIN_EMAIL=owner@example.com E2E_ADMIN_PASSWORD=local-admin-password npm run test:e2e
bash scripts/local-stack/stop.sh
```

The local stack has no Storage service, so cover-image upload is not covered by E2E.

The enquiry form allows 10 submissions per hour per connection. When re-running the suite several times, clear the counter:

```bash
psql -h 127.0.0.1 -p 54329 -U postgres -c "truncate public.rate_limit_events"
```

If Playwright cannot download its browser, point it at an installed Chrome with `PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/google-chrome`.

## Before each release

```bash
npm run typecheck && npm run lint && npm test && npm run test:db && npm run build && npm run test:e2e
```
