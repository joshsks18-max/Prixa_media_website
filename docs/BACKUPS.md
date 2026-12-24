# Backups and recovery

Once a week the website's database is copied to a private store in the owner's own Cloudflare account. It costs nothing on the free plans.

## What is saved

Enquiries, notes, status history, reminders, consent records, message history, blog posts, settings and the audit log. The admin's login email is saved, but not the password.

Not saved: blog cover photos (they live in Supabase Storage), short-lived visitor counters, and website settings and keys held in Cloudflare. The code and the database structure are in this repository.

## Where it is

Cloudflare dashboard → **Storage & databases** → **Workers KV** → **prixa-backups**:

- `latest`: the newest good copy. Never removed.
- `backup:YYYY-MM-DD`: one per week, removed after 12 weeks.
- `status`: when the last good backup ran, row counts, and the error if one failed.

Only people who can sign in to the Cloudflare account can open it. The copies hold customer details, so never put one in this repository (it is public), an email or a chat. If a customer asks for their data to be deleted, their details can stay in the copies for up to 12 weeks.

## How it works

1. The Cloudflare Worker `prixa-backup` (`workers/backup`) wakes daily at 20:30 UTC (2:00 AM IST) and carries on only if the last good backup is about a week old. A failed day is retried the next day. It has no public address.
2. It calls the Supabase Edge Function `backup` (`supabase/functions/backup`) with a secret key, and stores the copy.
3. It reads the stored copy back and does a practice restore: the function loads it into temporary tables, compares every row with the live data, and undoes everything. `latest` changes only if all tables match.

There is no alert when a backup fails: check `status` now and then.

## Recovering after losing the database

1. Create a new Supabase project and run every file in `supabase/migrations/` in order.
2. **Authentication → Users → Add user**: create the owner's login with the same email as before.
3. Copy the value of `latest` from Cloudflare into a file called `backup.json`.
4. `node scripts/restore-backup.mjs backup.json > restore.sql`, then run `restore.sql` in the new project's SQL editor (or with `psql` if it is too long). It stops without changing anything if the project already has enquiries.
5. Put the new project's URL and keys in the website's settings (see `DEPLOYMENT.md`) and redeploy.
6. Deploy the `backup` function to the new project and point the Worker's `BACKUP_URL` at it.
7. Delete `backup.json` and `restore.sql`.

`npm run test:db` rehearses steps 1 to 4 with made-up data.

## Changing it

- New database table: add it to `TABLE_ORDER` in `backup-sql.mjs`. The database test fails until you do.
- Edge Function: redeploy with JWT verification off (it checks its own key).
- Worker: `npx wrangler deploy --config workers/backup/wrangler.jsonc`.
- New key: store a new random value as the Worker secret `BACKUP_KEY`, put its SHA-256 in `key-hash.mjs`, and redeploy the function.
