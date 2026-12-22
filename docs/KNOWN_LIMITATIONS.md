# Known limitations

Things that are not finished, not verified, or waiting on the owner.

## Waiting on the owner

- **Logo**: the header and footer show a placeholder text wordmark and the favicon/app icon is a placeholder "P" monogram. Replace with the official files when supplied (see `INTEGRATIONS.md`).
- **Social media links**: hidden until real profile URLs are added to `config/brand.ts`.
- **Legal pages**: the privacy policy and terms are drafts written for this site. They need review by a lawyer familiar with India's Digital Personal Data Protection Act 2023 before launch.
- **Hosting choice and deployment**: nothing is deployed. See `DEPLOYMENT.md`.
- **Credentials**: no Supabase project, Resend, WhatsApp, Anthropic, analytics or Turnstile accounts are connected yet, so every integration is off.
- **Starter articles**: five drafts are in the database and stay unpublished until the owner reviews them.

## Not verified against live services

- Resend and the WhatsApp Cloud API are built from their documented APIs and tested with mocks only; no real email or message has been sent. Check the API details and `WHATSAPP_API_VERSION` against current docs on activation, and send one test message to the owner's own number first.
- The chatbot has not been run against the live Anthropic API (paid). Test it with a spend limit in place before switching it on for visitors.
- The CRM was tested end to end against real PostgREST and Supabase Auth binaries locally, not against a hosted Supabase project. Repeat the post-deploy checks in `DEPLOYMENT.md`.
- **Blog cover image upload** was not tested end to end, because the local test stack has no Storage service. Test it once on the real Supabase project.
- Hosting on Netlify with Cache Components should be confirmed on the first preview deploy.

## Design limits

- Weekly backups run outside the website (see `BACKUPS.md`). They do not include blog cover photos, and nobody is alerted when one fails.
- Rate limits in memory are per server instance; the database limit is shared. On a cold serverless start the in-memory window resets, which is why the database limit exists.
- The CRM does not yet flag leads that have passed the one-business-hour reply promise (the calculation exists in `lib/business-hours.ts` but is not wired into the dashboard). There is no SMS or phone alert; new-lead email alerts need Resend.
- Only one owner role exists. Adding staff accounts would need a roles design.
- Blog content is Markdown; there is no rich-text editor or image gallery beyond the cover image.
- The Gemini and Groq assistants are tested with mocked API responses only. Try a few chats on the live site after adding the key.
