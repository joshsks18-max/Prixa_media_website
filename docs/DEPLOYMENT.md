# Deployment

**Host from 2026-12-11: Cloudflare Workers Free** (the owner moved off Netlify Free after its monthly build credits ran out). `netlify.toml` stays so the old Netlify site keeps working as a fallback until the move is finished. Do not turn on any paid service without approval.

## Cloudflare (current host)

The site runs on Cloudflare Workers through the OpenNext adapter (`@opennextjs/cloudflare`). Files: `wrangler.jsonc` (Worker settings), `open-next.config.ts` (cache settings), `public/_headers` (long cache for build files).

Free plan facts checked 2026-12-11: commercial use allowed; 100,000 requests a day; 10 ms CPU per request; 3 MiB compressed Worker (this site: about 2.3 MiB); 3,000 build minutes a month; next/image uses Cloudflare Images (5,000 free a month, never billed on Free).

Choices made to fit Cloudflare Free:
- **Cache Components is off.** OpenNext does not fully support it yet (opennextjs-cloudflare PR #1318). Pages are classic static or dynamic routes; Insights and the sitemap render on each request so new articles appear at once.
- **Read-only page cache** (static assets): prerendered pages are served from files made at build time, so no KV/R2 storage is needed. Nothing uses time-based revalidation.
- **Share image is a file** (`app/opengraph-image.png`) instead of being drawn by code, which keeps the Worker under 3 MiB.
- **Visitor IP:** `HOSTING_PLATFORM=cloudflare` (in `wrangler.jsonc`) makes rate limits use `CF-Connecting-IP`.
- `proxy.ts` runs as OpenNext's experimental Node middleware. Every admin page checks the admin again, so it is not the only guard.

### Setting up (owner, once)
1. Sign up free at dash.cloudflare.com.
2. **Workers & Pages → Create → Import a repository** → connect GitHub → pick `Prixa_media_website`, branch `main`.
3. Worker name `prixa-media-website` (must match `name` in wrangler.jsonc). Build command `npm run cf:build`. Deploy command `npx opennextjs-cloudflare deploy`.
4. Under **Build variables and secrets** add every environment variable (pages are built with them). After the first deploy, add the same ones again under the Worker's **Settings → Variables and Secrets**, each as type **Secret**, so the running site has them too.
5. Test on the `prixa-media-website.<account>.workers.dev` address before any DNS change.

Every push to `main` then builds and deploys. Variable changes need a new deploy (push a commit or **Deployments → Retry/Redeploy**).

### Moving the domain (later, confirm each step with the owner)
A Worker can only use a custom domain whose DNS is on Cloudflare. Add `prixamedia.digital` to Cloudflare (Free), check every imported record against Hostinger (keep the Resend records under `mail.` and the root null-MX/SPF/DMARC exactly), switch the nameservers at Hostinger, then add the domain under the Worker's **Settings → Domains & Routes**. Afterwards set `workers_dev` off (or redirect it) so there is one public address.

## Netlify (previous host, fallback)

Netlify Free gives 300 credits a month; each production deploy costs 15. `netlify.toml` redirects `prixamedia.netlify.app` to the real domain.

## 1. Choose a host

| Option | Cost | Notes |
| --- | --- | --- |
| **Netlify Free** (recommended for ₹0) | Free | Netlify states commercial projects are allowed on Free, and a site over its limits is suspended rather than billed. Netlify announced Next.js 16 support ([changelog](https://www.netlify.com/changelog/next-js-16-deploy-on-netlify/)); confirm Cache Components and `proxy.ts` behave correctly on the first preview deploy. |
| Vercel Pro | US$20/month per seat | Built by the Next.js team, so the best fit technically. Vercel Hobby (free) is for personal, non-commercial use only, so it is not an option for a business site. |

Either way, connect the GitHub repository, set the build command to `npm run build`, Node 22 or newer, and add the environment variables from `.env.example` in the host's dashboard (never in Git).

## 2. Supabase (free plan)

1. Create a project at supabase.com (region: Mumbai `ap-south-1` is closest to Chennai).
2. Apply the migrations in order, either with the Supabase CLI (`supabase link` then `supabase db push`) or by pasting each file from `supabase/migrations/` into the SQL editor:
   - `…0100_init.sql` tables, RLS, functions
   - `…0200_blog_drafts.sql` five draft articles (they stay drafts)
   - `…0300_enquiry_functions.sql` enquiry submit, job claiming, metrics
   - `…0400_storage.sql` `blog-images` bucket and policies
3. **Authentication → Providers → Email**: turn off "Allow new users to sign up".
4. Create the owner: **Authentication → Users → Add user** with the owner's email and a strong password (tick "Auto confirm"). Then in the SQL editor:
   ```sql
   insert into public.admin_profiles (id, email)
   select id, email from auth.users where email = lower('OWNER_EMAIL_HERE');
   ```
5. **Authentication → URL configuration**: set the Site URL to `https://prixamedia.digital`.
6. Copy the project URL, the `anon` key and the `service_role` key (Project Settings › API Keys › **Legacy API keys** tab; both start with `eyJ`) into the host's environment variables. Paste the real key values, then redeploy. The service-role key goes only in `SUPABASE_SERVICE_ROLE_KEY`.

Netlify only picks up new environment variables on the next deploy. Any push to `main` redeploys; in the Netlify dashboard the button is under the project's **Deploys** tab › **Trigger deploy** › **Deploy site**.

## 3. Secrets

Generate `CRON_SECRET`, `UNSUBSCRIBE_SECRET` and `IP_HASH_SALT` with `openssl rand -base64 32` and set them on the host.

## 4. Scheduled worker

Follow-ups, retries and owner reminders are sent by `GET /api/cron/process-jobs` with header `Authorization: Bearer <CRON_SECRET>`. Call it every 10–15 minutes. Free options:

- **Supabase pg_cron + pg_net** (recommended: it also keeps the free project from pausing). In the SQL editor, after enabling both extensions under Database → Extensions:
  ```sql
  select cron.schedule('prixa-process-jobs', '*/15 * * * *', $$
    select net.http_get(
      url := 'https://prixamedia.digital/api/cron/process-jobs',
      headers := jsonb_build_object('Authorization', 'Bearer ' || 'CRON_SECRET_HERE')
    );
  $$);
  ```
  Store the secret in Supabase Vault instead of plain text if you prefer.
- **GitHub Actions** scheduled workflow calling the URL with `curl` (store the secret as a repository secret).
- The host's own scheduler (Netlify Scheduled Functions or Vercel Schedules).

Until a scheduler and `ENABLE_SCHEDULED_FOLLOWUPS=true` are in place, follow-up emails are not queued at all.

## 5. Domain

Point `prixamedia.digital` at the host following its DNS instructions, set `NEXT_PUBLIC_SITE_URL=https://prixamedia.digital`, and redeploy.

## 6. After the first deploy

- Submit an enquiry and check it appears in `/admin/leads`.
- Sign in at `/admin/login`; confirm a second account cannot sign up.
- Publish one article and confirm it shows on `/insights` and in `/sitemap.xml`.
- Check `/robots.txt` blocks `/admin` and `/api/`.
- Add the site to Google Search Console and submit the sitemap.
- Check `https://www.prixamedia.digital/services` redirects to `https://prixamedia.digital/services` (set in `next.config.ts`).
