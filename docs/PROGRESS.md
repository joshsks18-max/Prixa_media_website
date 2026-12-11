# Progress

Branch `build/website`. Last updated 2026-12-10.

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Foundation: tokens, fonts, theme switcher, config, layout shell, UI primitives | Done |
| 2 | Header, mobile drawer, footer, homepage, 3D hero with static and reduced-motion fallbacks, contact dock | Done |
| 3 | Services overview, 4 service pages (40 offerings), About, Enquiry, Thank-you, Insights list and article pages, legal drafts, 404 | Done |
| 4 | Supabase migrations and RLS, Supabase clients, owner auth, enquiry API (validation, rate limits, idempotency, honeypot, Turnstile) | Done |
| 5 | CRM: dashboard, leads list and detail, notes, reminders, contact log, archive/delete, pipeline board, CSV export, manual lead entry; blog CMS; settings and audit log | Done |
| 6 | Outbox worker, Resend email, WhatsApp Cloud API and webhook, follow-ups and unsubscribe, owner reminders, Prixa AI chatbot and non-AI guide | Done, all off by default, tested with mocks only |
| 7 | Metadata, sitemap, robots, manifest, Open Graph image, JSON-LD, consent-aware analytics, security headers | Done |
| 8 | Tests and documentation | Done |

## Latest checks (2026-12-10)

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass, no warnings |
| `npm test` | 53 of 53 pass |
| `npm run test:db` | All database tests pass |
| `npm run build` | Pass |
| `npm run test:e2e` (local stack) | 38 of 38 pass (public pages on desktop and mobile, full CRM and blog flow) |

## Bugs found by testing and fixed

- The lead page's Status field had no accessible name because a card heading reused its id.
- The login rate limit counted successful sign-ins; it now counts failures only.
- The reminder form overflowed its card on narrow screens.
- The blog editor page had no h1.

## Deployment

- Live on Netlify Free at https://prixamedia.netlify.app (builds `main`).
- Supabase project `prixa-media` (Mumbai, free) with all migrations applied; owner account set as CRM admin.

## After launch

- 2026-12-11: After a successful submit the enquiry form clears itself and the visitor goes to the thank-you page (the owner preferred this to an in-page message), so the same visitor can send another enquiry. "Complete Business Growth Solution" and "Not Sure Yet" are chosen on their own: picking one clears and locks the four services, and the API rejects any other combination.
- 2026-12-11: Free guided website assistant ("Prixa Guide", not AI, ₹0). It asks business type, main challenge and goal one at a time with buttons, recommends services from `config/services.ts` (logic and all copy in `config/chat-guide.ts`), answers common questions from `config/faq.ts`, and offers a callback form with explicit consent that saves a CRM lead (source Chatbot) through `/api/enquiry` with the same validation, rate limit, honeypot, timing check and Turnstile as the enquiry form. Turning `ENABLE_AI_CHATBOT` on later swaps it for the AI chat. Unit tests for every answer combination and E2E on desktop and mobile, including the lead reaching the CRM.
- 2026-12-11: Optional free AI assistant. `GEMINI_API_KEY` + `ENABLE_AI_CHATBOT=true` switches the chat to Prixa AI on Google's Gemini free tier (`lib/chat/gemini.ts`; Groq is also supported). Same limits as before, and the visitor is moved to the guided questions automatically when the free quota runs out, the key fails, or the daily cap is reached. Privacy policy updated for Gemini's free-tier data use. Switched on in production the same day (`GEMINI_API_KEY` and `ENABLE_AI_CHATBOT=true` set in Netlify).

## Next

1. Connect the `prixamedia.digital` domain in Netlify and set `NEXT_PUBLIC_SITE_URL`.
2. Official logo and social links.
3. Legal review of the privacy policy and terms.
4. Activate integrations one at a time with approval (`INTEGRATIONS.md`).

See `KNOWN_LIMITATIONS.md` for what is not yet verified.
