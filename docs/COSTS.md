# Operating costs and monitoring

Prices were checked on 2026-12-10 and change often; re-check each provider's pricing page before activating anything.

## What it costs to run

| Item | Needed? | Cost | Notes |
| --- | --- | --- | --- |
| Hosting: Netlify Free | Yes (or Vercel Pro) | ₹0 | Commercial use allowed; site is suspended, not billed, if limits are exceeded. |
| Hosting: Vercel Pro | Alternative | US$20/month per seat | Vercel Hobby is non-commercial only. |
| Supabase Free | Yes | ₹0 | 500 MB database. Free projects pause after about a week with no database activity; the scheduled worker keeps it active. |
| Domain `prixamedia.digital` | Already owned | Renewal only | |
| Resend Free | Optional | ₹0 | 3,000 emails/month, 100/day. |
| Cloudflare Turnstile | Optional | ₹0 | |
| GA4, Meta Pixel | Optional | ₹0 | |
| WhatsApp Cloud API | Optional, **paid** | Per message | Utility templates are charged per delivered message in India. Needs approval. |
| Google Gemini API (chatbot, default) | Free tier | ₹0 | Daily limits; no billing set up, so it cannot charge. Free-tier chats may be used by Google to improve products. Falls back to the guided questions at the limit. |
| Groq API (chatbot, alternative) | Free plan | ₹0 | Daily request/token limits; no card on file, so it cannot charge. When the limit is hit, visitors get the guided questions. |
| Anthropic API (chatbot) | Optional, **paid** | Per token | No free tier. Set a monthly spend limit in the Anthropic Console. Needs approval. |

**Minimum: ₹0 per month** (Netlify Free + Supabase Free + Resend Free), plus the domain renewal.

## Keeping paid services in check

- Chatbot: the Console spend limit is the hard cap. In the app, `AI_DAILY_REQUEST_LIMIT` caps site-wide requests per day, `AI_MAX_MESSAGES_PER_SESSION` caps each conversation, `AI_MAX_OUTPUT_TOKENS` caps each reply, and visitors are limited per hour. Choosing a smaller model in `ANTHROPIC_MODEL` lowers the cost per reply.
- WhatsApp: only a confirmation is sent, only to people who opted in. Turn it off any time in CRM → Settings or with `ENABLE_WHATSAPP_AUTOMATION=false`.
- Any provider can be switched off instantly by setting its `ENABLE_` flag to `false` and redeploying.

## Monitoring

- **CRM → Settings**: provider status, automation switches and the audit log.
- **Lead page → Communication history**: every message sent, skipped or failed, with the reason.
- **Supabase dashboard**: database size, API and auth usage, logs. Turn on the weekly usage email.
- **Host dashboard**: build and function logs, bandwidth.
- **Resend dashboard**: deliveries, bounces and complaints.
- **Anthropic Console**: usage and spend against the limit.
- **Google Search Console**: indexing and search performance.
- Uptime: a free monitor (for example UptimeRobot) on `/` and `/robots.txt` emails you if the site goes down.
