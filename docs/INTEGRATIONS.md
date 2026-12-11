# Turning integrations on

Every integration is off until its `ENABLE_` flag is `true` **and** its credentials are set. Change variables in the host's dashboard and redeploy. Then switch the matching automation on in **CRM → Settings**; each switch there shows whether its provider is ready.

Paid items (WhatsApp, Anthropic) need the owner's explicit approval and a spending cap before activation.

## Email confirmations, owner alerts and follow-ups — Resend (free tier)

1. Create a Resend account and add the domain `prixamedia.digital`. Add the DNS records Resend shows (SPF, DKIM) and wait until it says Verified.
2. Create an API key with "sending access" only.
3. Set `RESEND_API_KEY`, `EMAIL_FROM` (for example `Prixa Media <hello@prixamedia.digital>`), `OWNER_NOTIFICATION_EMAIL`, and `ENABLE_EMAIL_AUTOMATION=true`.
4. For follow-ups also set `ENABLE_SCHEDULED_FOLLOWUPS=true` and the scheduler from `DEPLOYMENT.md`.
5. In CRM → Settings, switch on the emails you want.

What gets sent: a confirmation to every new enquiry; a new-lead alert to the owner; follow-ups after 2 and 5 business days, **only** to people who ticked the marketing email box, and only while the lead is still "New" and not contacted, replied, paused, archived or unsubscribed. Every follow-up has an unsubscribe link and a one-click unsubscribe header.

Check API details against Resend's current docs on activation.

## WhatsApp confirmations — Meta WhatsApp Cloud API (paid per message)

1. Verify the business in Meta Business Manager, create a WhatsApp Business Account and register +91 9843757270 (a number registered with the Cloud API cannot be used in the normal WhatsApp app at the same time).
2. Create and get approval for a **utility** template, for example: "Hi {{1}}, thanks for contacting Prixa Media. We received your enquiry {{2}} and will reply within one business hour (Mon–Sat, 9 AM–6 PM IST)." The code sends the first name as `{{1}}` and the reference as `{{2}}`.
3. Create a permanent system-user access token.
4. Set `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` (any random string), `WHATSAPP_TEMPLATE_NAME`, `WHATSAPP_TEMPLATE_LANGUAGE`, and `ENABLE_WHATSAPP_AUTOMATION=true`. Confirm `WHATSAPP_API_VERSION` against Meta's current Graph API version.
5. In the Meta app, set the webhook URL to `https://prixamedia.digital/api/webhooks/whatsapp` with the same verify token and subscribe to `messages`.

Messages go only to people who ticked the WhatsApp consent box. Replying STOP opts them out. Delivery statuses and replies appear in the lead's history.

## Prixa AI chatbot — Google Gemini free tier (₹0, default)

1. Go to https://aistudio.google.com and sign in with your Google account. Accept the terms. Do **not** set up billing: without billing the project stays on the free tier and cannot be charged.
2. Open **Get API key** → **Create API key**, choose the default project, and copy the key.
3. In Netlify: Project configuration → Environment variables → add `GEMINI_API_KEY` (the key, marked secret) and `ENABLE_AI_CHATBOT=true`.
4. Redeploy (push any commit to `main`) so the change takes effect.

Model: `GEMINI_MODEL` (default `gemini-3.5-flash-lite`). Free-tier limits are shown in AI Studio under Rate limits and reset at midnight Pacific time (1:30 PM IST). When Gemini answers "too many requests", the key stops working, or `AI_DAILY_REQUEST_LIMIT` (200) is reached, the visitor is switched to the guided questions for the rest of their visit.

Data: on the free tier Google may use chats to improve its products and people may review them. The privacy policy says so, and the chat asks visitors not to share sensitive details. Moving to Gemini's paid tier (needs approval) stops this.

To switch the AI off, set `ENABLE_AI_CHATBOT=false` (or delete the key) and redeploy.

## Prixa AI chatbot — Groq free plan (₹0, alternative)

1. Sign in at https://console.groq.com (Google sign-in works; no card needed) and stay on the Free plan. Do not add billing.
2. Open **API Keys**, choose **Create API Key**, name it `prixa-website`, and copy it (it is shown once).
3. In Netlify: Project configuration → Environment variables → add `GROQ_API_KEY` (the key) and `ENABLE_AI_CHATBOT=true`. Mark the key as a secret.
4. Redeploy (push any commit to `main`) so the change takes effect.

Model: `GROQ_MODEL` (default `openai/gpt-oss-20b`). Groq's free plan allows roughly 1,000 requests a day on this model; current limits are on Groq's Limits page. When Groq answers "too many requests", or the key stops working, or `AI_DAILY_REQUEST_LIMIT` is reached, the visitor is switched to the guided questions for the rest of their visit. Groq says it does not keep request data by default except short-term logs for errors and abuse (up to 30 days); turn those off in Groq's Data Controls if you prefer.

To switch the AI off again, set `ENABLE_AI_CHATBOT=false` (or delete the key) and redeploy.

## Prixa AI chatbot — Anthropic API (paid per use, alternative)

1. Create a key in the Anthropic Console and **set a monthly spend limit** there.
2. Set `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` (default `claude-opus-5-5`; a smaller model costs less), and `ENABLE_AI_CHATBOT=true`.
3. Limits: `AI_MAX_MESSAGES_PER_SESSION` (16), `AI_MAX_OUTPUT_TOKENS` (1500), `AI_DAILY_REQUEST_LIMIT` (200 site-wide per day), plus per-visitor hourly limits.

When off, the chat button opens a clearly labelled non-AI service guide that points to the enquiry form, WhatsApp and phone. The assistant never quotes prices or promises results, and conversation text is not stored.

## Analytics — GA4 and Meta Pixel (free)

Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` and/or `NEXT_PUBLIC_META_PIXEL_ID`, and `ENABLE_ANALYTICS=true`. Scripts load only after a visitor accepts the cookie banner. Events never include names, phone numbers, emails or message text.

## Bot protection — Cloudflare Turnstile (free)

Create a Turnstile widget for `prixamedia.digital`, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. The enquiry form then requires the check.

## Logo and social links

Put the official logo files in `public/logos/` and point `config/brand.ts` at them; the placeholder wordmark in `components/layout/Logo.tsx` is replaced, not redesigned. Add real profile URLs to `brand.social` in `config/brand.ts`; empty ones stay hidden.
