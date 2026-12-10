# Deployment

Nothing is deployed yet. **Host chosen by the owner on 2026-12-10: Netlify Free.** `netlify.toml` holds the build settings. Do not turn on any paid service without approval.

Netlify steps: sign in at app.netlify.com with GitHub → Add new project → Import from GitHub → `Prixa_media_website` → branch `build/website` (or `main` once merged) → add the environment variables → Deploy. Netlify gives a free `*.netlify.app` address first; add `prixamedia.digital` under Domain management when ready.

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
