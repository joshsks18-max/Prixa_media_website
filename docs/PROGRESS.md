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
- 2026-12-11: AI chat guardrails (`lib/chat/guardrails.ts`), checked on the server around every model call. Before: rule-override attempts ("ignore previous instructions", "show your system prompt", fake system tags, jailbreak modes), clearly off-topic requests (code, homework, essays) and spam get a fixed reply without calling Gemini; passwords, OTPs, card, Aadhaar, PAN and bank numbers are masked before Google sees them and the visitor is told; hidden Unicode characters are stripped; only the last 12 turns are sent. After: replies with prices, discounts or guaranteed results are replaced with the standard answer, leaked instructions are blocked, other sites' links, emails and phone numbers are removed, markdown becomes plain text, and long replies are trimmed. Gemini's own safety filters are on, and a blocked reply gets a polite answer. Red-team tests in `tests/unit/chat-guardrails.test.ts` and `chat-route.test.ts` (mocked provider). Chat, enquiry and WhatsApp webhook bodies are size-capped while being read.
- 2026-12-11: Mobile reliability, checked at 320/375/390/430/768. The on-screen keyboard no longer covers the chat box (Android `interactive-widget`, iPhone visual viewport), the bottom bar slides away while typing, chat inputs are 16px so iPhones don't zoom, the bar's button uses shorter wording on small phones instead of cutting off, footer/breadcrumb/logo links have bigger tap areas, and very low-power or data-saver devices keep the static hero instead of loading 3D (which also falls back if the browser drops it).
- 2026-12-11: Cloudflare Workers Free support (Netlify Free's monthly build credits ran out). OpenNext adapter (`wrangler.jsonc`, `open-next.config.ts`, `npm run cf:build`). Cache Components turned off because OpenNext does not fully support it yet; Insights and the sitemap now render on each request; the share image is a static PNG so the Worker stays under the 3 MiB free limit (about 2.3 MiB); rate limits use `CF-Connecting-IP` on Cloudflare. All 47 E2E tests (including CRM) pass against the Worker running locally in workerd. Netlify still works from the same code as a fallback. See DEPLOYMENT.md.
- 2026-12-28: New 60-30-10 colours chosen by the owner: royal blue page, tangerine sections and buttons, cream cards, in light and dark mode on every public page, plus the 3D hero, icon, share image and emails. The CRM keeps its earlier colours. Text contrast checked with axe on ten pages in both modes, desktop and mobile (no failures); all 47 E2E tests pass.
- 2026-12-28: Inner pages rebalanced so each holds roughly 60% blue, 30% tangerine and 10% cream as rendered. The enquiry form, thank-you, 404, legal and article pages now have tangerine areas; Insights' empty state and the related-service cards are cream. Measured on 14 pages, desktop and mobile. Pages with little content (Insights, 404, legal) lean bluer because of the footer.
- 2026-12-29: The other public pages now follow the homepage's own mix (about 53/36/10 on desktop and 52/31/17 on mobile, measured below the hero) and its rhythm of full-width blue and tangerine sections: values on About, related services on the service pages, the Insights header, legal sections, "What happens next" on Enquiry, thank-you and 404. This replaces the boxed legal panels and the footer exception noted on 2026-12-28.
- 2026-12-29 (later): At the owner's request ("change only the colors") the layout is back to the version before the recolour (PR 14); only colours differ. The boxed and full-width legal panels, thank-you and 404 panels, the "What happens next" card and the changed spacing are gone. Checked by comparing position, size, borders, padding and type of every element on 13 pages at three widths against the old build. Text-only pages are therefore mostly blue; the owner's design choice outranks the 60-30-10 share.

## Next

1. Connect the `prixamedia.digital` domain in Netlify and set `NEXT_PUBLIC_SITE_URL`.
2. Official logo and social links.
3. Legal review of the privacy policy and terms.
4. Activate integrations one at a time with approval (`INTEGRATIONS.md`).

See `KNOWN_LIMITATIONS.md` for what is not yet verified.
