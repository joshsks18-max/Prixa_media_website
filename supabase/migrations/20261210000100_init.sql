-- Prixa Media CRM + CMS schema
-- Applies to Supabase Postgres. Every table has row-level security enabled.
-- Public visitors can only read published blog content; everything else requires an admin.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.lead_status as enum (
  'new',
  'contacted',
  'consultation_scheduled',
  'strategy_discussion',
  'proposal_sent',
  'negotiation',
  'won',
  'lost'
);

create type public.lead_source as enum ('website_form', 'chatbot', 'whatsapp', 'phone', 'email', 'referral', 'manual', 'other');

create type public.comm_channel as enum ('email', 'whatsapp');

create type public.comm_kind as enum (
  'enquiry_confirmation',
  'followup_1',
  'followup_2',
  'owner_new_lead',
  'owner_reminder'
);

create type public.job_status as enum ('pending', 'processing', 'sent', 'failed', 'cancelled', 'skipped');

create type public.post_status as enum ('draft', 'published');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin profiles. A row here == authorised CRM owner. Created manually (see docs/DEPLOYMENT.md).
-- ---------------------------------------------------------------------------
create table public.admin_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  display_name text check (char_length(display_name) <= 100),
  created_at timestamptz not null default now()
);

-- SECURITY DEFINER so policies can call it without recursive RLS checks.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_profiles where id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Leads
-- ---------------------------------------------------------------------------
create sequence public.lead_reference_seq start 1001;

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('PM-' || nextval('public.lead_reference_seq')::text),
  full_name text not null check (char_length(full_name) between 2 and 100),
  business_name text not null default '' check (char_length(business_name) <= 120),
  phone_e164 text not null check (phone_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  phone_raw text check (char_length(phone_raw) <= 40),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  services text[] not null default '{}' check (cardinality(services) between 0 and 10),
  challenges text not null default '' check (char_length(challenges) <= 4000),
  status public.lead_status not null default 'new',
  source public.lead_source not null default 'website_form',
  utm_source text check (char_length(utm_source) <= 120),
  utm_medium text check (char_length(utm_medium) <= 120),
  utm_campaign text check (char_length(utm_campaign) <= 160),
  utm_term text check (char_length(utm_term) <= 160),
  utm_content text check (char_length(utm_content) <= 160),
  referrer text check (char_length(referrer) <= 500),
  landing_page text check (char_length(landing_page) <= 500),
  idempotency_key uuid unique,
  ip_hash text check (char_length(ip_hash) <= 128),
  user_agent text check (char_length(user_agent) <= 400),
  marketing_email_consent boolean not null default false,
  whatsapp_consent boolean not null default false,
  unsubscribed_at timestamptz,
  automation_paused boolean not null default false,
  follow_up_at timestamptz,
  last_contacted_at timestamptz,
  responded_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index leads_created_at_idx on public.leads (created_at desc);
create index leads_status_idx on public.leads (status) where archived_at is null;
create index leads_follow_up_idx on public.leads (follow_up_at) where follow_up_at is not null and archived_at is null;
create index leads_email_idx on public.leads (lower(email));
create index leads_phone_idx on public.leads (phone_e164);
create index leads_ip_recent_idx on public.leads (ip_hash, created_at desc);
create index leads_services_gin on public.leads using gin (services);
create index leads_search_idx on public.leads using gin (
  to_tsvector('simple', coalesce(full_name, '') || ' ' || coalesce(business_name, '') || ' ' || coalesce(email, '') || ' ' || coalesce(phone_e164, ''))
);

create trigger leads_updated_at before update on public.leads
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Notes, status history, reminders
-- ---------------------------------------------------------------------------
create table public.lead_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  author_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index lead_notes_lead_idx on public.lead_notes (lead_id, created_at desc);

create table public.lead_status_history (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  from_status public.lead_status,
  to_status public.lead_status not null,
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index lead_status_history_lead_idx on public.lead_status_history (lead_id, created_at desc);

-- Status history is written by trigger so every change path (UI, API, SQL) is recorded.
create or replace function public.record_lead_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.lead_status_history (lead_id, from_status, to_status, changed_by)
    values (new.id, null, new.status, auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.lead_status_history (lead_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
    -- Moving past "new" counts as contact; stops automated follow-ups.
    if new.status <> 'new' and new.last_contacted_at is null then
      new.last_contacted_at := now();
    end if;
  end if;
  return new;
end;
$$;

create trigger leads_status_history_ins after insert on public.leads
  for each row execute function public.record_lead_status_change();
create trigger leads_status_history_upd before update of status on public.leads
  for each row execute function public.record_lead_status_change();

create table public.follow_up_reminders (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  due_at timestamptz not null,
  note text not null default '' check (char_length(note) <= 1000),
  completed_at timestamptz,
  notified_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index follow_up_reminders_due_idx on public.follow_up_reminders (due_at) where completed_at is null;
create index follow_up_reminders_lead_idx on public.follow_up_reminders (lead_id);

-- ---------------------------------------------------------------------------
-- Consent records (append-only evidence of what the person agreed to)
-- ---------------------------------------------------------------------------
create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  consent_type text not null check (consent_type in ('contact', 'marketing_email', 'whatsapp')),
  granted boolean not null,
  wording text not null check (char_length(wording) <= 1000),
  source text not null check (char_length(source) <= 60),
  ip_hash text,
  created_at timestamptz not null default now()
);
create index consent_records_lead_idx on public.consent_records (lead_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Communication outbox + logs
-- ---------------------------------------------------------------------------
create table public.communication_jobs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads (id) on delete cascade,
  channel public.comm_channel not null,
  kind public.comm_kind not null,
  status public.job_status not null default 'pending',
  scheduled_for timestamptz not null default now(),
  attempts int not null default 0 check (attempts >= 0),
  max_attempts int not null default 5 check (max_attempts between 1 and 20),
  locked_at timestamptz,
  last_error text check (char_length(last_error) <= 2000),
  idempotency_key text not null unique check (char_length(idempotency_key) <= 200),
  provider_message_id text,
  payload jsonb not null default '{}'::jsonb,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index communication_jobs_due_idx on public.communication_jobs (scheduled_for) where status = 'pending';
create index communication_jobs_lead_idx on public.communication_jobs (lead_id);
create index communication_jobs_provider_idx on public.communication_jobs (provider_message_id) where provider_message_id is not null;
create trigger communication_jobs_updated_at before update on public.communication_jobs
  for each row execute function public.set_updated_at();

create table public.communication_logs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads (id) on delete cascade,
  job_id uuid references public.communication_jobs (id) on delete set null,
  channel text not null check (channel in ('email', 'whatsapp', 'phone', 'meeting', 'other')),
  direction text not null default 'outbound' check (direction in ('outbound', 'inbound')),
  status text not null check (char_length(status) <= 40),
  provider_message_id text,
  summary text check (char_length(summary) <= 2000),
  detail jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index communication_logs_lead_idx on public.communication_logs (lead_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Blog
-- ---------------------------------------------------------------------------
create table public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 300),
  created_at timestamptz not null default now()
);

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null check (char_length(title) between 3 and 160),
  excerpt text not null default '' check (char_length(excerpt) <= 400),
  content_md text not null default '' check (char_length(content_md) <= 100000),
  cover_image_url text check (cover_image_url is null or cover_image_url ~ '^https://'),
  cover_image_alt text not null default '' check (char_length(cover_image_alt) <= 200),
  category_id uuid references public.blog_categories (id) on delete set null,
  status public.post_status not null default 'draft',
  featured boolean not null default false,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 170),
  published_at timestamptz,
  author_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint published_requires_date check (status = 'draft' or published_at is not null)
);
create index blog_posts_public_idx on public.blog_posts (published_at desc) where status = 'published';
create index blog_posts_category_idx on public.blog_posts (category_id);
create trigger blog_posts_updated_at before update on public.blog_posts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Chatbot usage (no transcripts), settings, audit log, rate limiting
-- ---------------------------------------------------------------------------
create table public.chatbot_sessions (
  id uuid primary key default gen_random_uuid(),
  session_hash text not null unique check (char_length(session_hash) <= 128),
  message_count int not null default 0,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  lead_id uuid references public.leads (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index chatbot_sessions_created_idx on public.chatbot_sessions (created_at desc);
create trigger chatbot_sessions_updated_at before update on public.chatbot_sessions
  for each row execute function public.set_updated_at();

create table public.site_settings (
  key text primary key check (key ~ '^[a-z0-9_]+$'),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (char_length(action) <= 80),
  entity text not null check (char_length(entity) <= 60),
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create table public.rate_limit_events (
  id bigint generated always as identity primary key,
  bucket text not null check (char_length(bucket) <= 40),
  key_hash text not null check (char_length(key_hash) <= 128),
  created_at timestamptz not null default now()
);
create index rate_limit_events_lookup_idx on public.rate_limit_events (bucket, key_hash, created_at desc);

-- Atomic "record + count" used by server routes (service role only).
create or replace function public.rate_limit_hit(p_bucket text, p_key text, p_window_seconds int, p_max int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  hits int;
begin
  delete from public.rate_limit_events where created_at < now() - interval '1 day';
  select count(*) into hits from public.rate_limit_events
    where bucket = p_bucket and key_hash = p_key and created_at > now() - make_interval(secs => p_window_seconds);
  if hits >= p_max then
    return false;
  end if;
  insert into public.rate_limit_events (bucket, key_hash) values (p_bucket, p_key);
  return true;
end;
$$;
revoke all on function public.rate_limit_hit(text, text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, text, int, int) to service_role;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.admin_profiles enable row level security;
alter table public.leads enable row level security;
alter table public.lead_notes enable row level security;
alter table public.lead_status_history enable row level security;
alter table public.follow_up_reminders enable row level security;
alter table public.consent_records enable row level security;
alter table public.communication_jobs enable row level security;
alter table public.communication_logs enable row level security;
alter table public.blog_categories enable row level security;
alter table public.blog_posts enable row level security;
alter table public.chatbot_sessions enable row level security;
alter table public.site_settings enable row level security;
alter table public.audit_logs enable row level security;
alter table public.rate_limit_events enable row level security;

-- Admin profile: an admin can read their own row. No one can create admins through the API.
create policy admin_profiles_self_read on public.admin_profiles
  for select to authenticated using (id = auth.uid());

-- Full admin access to CRM tables.
create policy leads_admin_all on public.leads for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy lead_notes_admin_all on public.lead_notes for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy lead_status_history_admin_read on public.lead_status_history for select to authenticated using (public.is_admin());
create policy reminders_admin_all on public.follow_up_reminders for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy consent_admin_read on public.consent_records for select to authenticated using (public.is_admin());
create policy consent_admin_insert on public.consent_records for insert to authenticated with check (public.is_admin());
create policy jobs_admin_read on public.communication_jobs for select to authenticated using (public.is_admin());
create policy jobs_admin_update on public.communication_jobs for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy logs_admin_all on public.communication_logs for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy chatbot_admin_read on public.chatbot_sessions for select to authenticated using (public.is_admin());
create policy settings_admin_all on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy audit_admin_read on public.audit_logs for select to authenticated using (public.is_admin());
create policy audit_admin_insert on public.audit_logs for insert to authenticated with check (public.is_admin() and actor_id = auth.uid());

-- Blog: public can read categories and published posts only.
create policy categories_public_read on public.blog_categories for select to anon, authenticated using (true);
create policy categories_admin_write on public.blog_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy posts_public_read on public.blog_posts for select to anon, authenticated
  using (status = 'published' and published_at <= now());
create policy posts_admin_all on public.blog_posts for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Defence in depth: anon has no table privileges on private tables at all.
revoke all on public.admin_profiles, public.leads, public.lead_notes, public.lead_status_history,
  public.follow_up_reminders, public.consent_records, public.communication_jobs, public.communication_logs,
  public.chatbot_sessions, public.site_settings, public.audit_logs, public.rate_limit_events from anon;
revoke insert, update, delete on public.blog_posts, public.blog_categories from anon;
revoke all on sequence public.lead_reference_seq from anon;
-- The owner adds manual leads with their own session; the default reference needs the sequence (RLS still gates the insert).
grant usage on sequence public.lead_reference_seq to authenticated;

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------
insert into public.blog_categories (slug, name, description) values
  ('personal-branding', 'Personal Branding', 'Visibility, authority and content for founders and professionals.'),
  ('digital-marketing', 'Digital Marketing', 'Reaching the right audience and generating better enquiries.'),
  ('web-development', 'Web Development', 'Websites and digital experiences that convert.'),
  ('business-automation', 'Business Automation', 'Systems, AI and workflows that save time.'),
  ('business-growth', 'Business Growth', 'Connecting brand, marketing, technology and operations.');

-- Automation defaults: everything off until the owner switches it on in /admin/settings.
insert into public.site_settings (key, value) values
  ('automation', '{"email_confirmation": false, "whatsapp_confirmation": false, "followups": false, "owner_notifications": false, "owner_reminders": false}'::jsonb);
