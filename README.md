# Prixa Media — website and CRM

Website, private CRM and blog for **Prixa Media** ("We Decode. You Grow."), Chennai, Tamil Nadu.

- Public site: home, services (4 services, 40 offerings), about, enquiry form, Insights blog, legal pages, custom 404.
- Private CRM at `/admin`: lead dashboard, lead list and detail, notes, reminders, pipeline board, CSV export, blog editor, automation settings, audit log.
- Optional integrations, all **off by default**: Prixa AI chatbot (Anthropic), email (Resend), WhatsApp (Meta Cloud API), GA4 and Meta Pixel (consent only), Cloudflare Turnstile.

## Quick start

```bash
npm install
cp .env.example .env.local    # fill in what you have; everything optional is off
npm run dev                   # http://localhost:3000
```

Without Supabase settings the public site works fully, and the enquiry form says online enquiries are unavailable and offers WhatsApp and phone instead. It never pretends to save a lead.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest), no network |
| `npm run test:db` | Migrations and row-level-security tests on a throwaway local Postgres |
| `npm run test:e2e` | Browser tests (Playwright); see `docs/TESTING.md` |

## Project layout

```
app/(site)/        public pages
app/admin/         CRM (login + pages behind Supabase Auth)
app/api/           enquiry, chat, cron worker, unsubscribe, WhatsApp webhook, CSV export
components/        UI, layout, sections, 3D hero, forms, chatbot, admin
config/            all site copy: brand, navigation, services, FAQ, content, legal
lib/               env + flags, validation, Supabase clients, auth, messaging, blog, CRM, security
supabase/migrations  database schema, RLS, functions, blog drafts, storage bucket
scripts/           DB test runner, local Supabase-compatible stack for E2E
tests/unit, tests/e2e
docs/              plan, architecture, progress, deployment, testing, integrations, owner guide, costs, limitations
```

## Documentation

- [Owner guide](docs/OWNER_GUIDE.md): using the CRM and blog day to day
- [Deployment](docs/DEPLOYMENT.md): hosting, Supabase setup, admin user, scheduled jobs
- [Integrations](docs/INTEGRATIONS.md): turning on email, WhatsApp, chatbot, analytics, Turnstile
- [Costs and monitoring](docs/COSTS.md)
- [Known limitations](docs/KNOWN_LIMITATIONS.md)
- [Architecture](docs/ARCHITECTURE.md), [Testing](docs/TESTING.md), [Progress](docs/PROGRESS.md), [Plan](docs/PROJECT_PLAN.md)

## Ground rules

See `CLAUDE.md`. In short: no invented testimonials, numbers or guarantees, no public prices, no paid service is switched on without the owner's approval, and no secret ever goes in a `NEXT_PUBLIC_` variable or in Git.
