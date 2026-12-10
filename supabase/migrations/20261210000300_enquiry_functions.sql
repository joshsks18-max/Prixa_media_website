-- Atomic enquiry submission and outbox claiming. Both are callable by the service role only.

-- submit_enquiry: inserts the lead, consent records and communication jobs in ONE transaction.
-- Idempotent: a repeated idempotency_key returns the existing lead without creating anything new.
create or replace function public.submit_enquiry(p jsonb)
returns table (lead_id uuid, reference text, created boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_ref text;
  v_key uuid := (p->>'idempotency_key')::uuid;
  j jsonb;
  c jsonb;
begin
  if v_key is null then
    raise exception 'idempotency_key is required' using errcode = '22023';
  end if;

  select l.id, l.reference into v_id, v_ref from public.leads l where l.idempotency_key = v_key;
  if found then
    return query select v_id, v_ref, false;
    return;
  end if;

  begin
    insert into public.leads (
      full_name, business_name, phone_e164, phone_raw, email, services, challenges, source,
      utm_source, utm_medium, utm_campaign, utm_term, utm_content, referrer, landing_page,
      idempotency_key, ip_hash, user_agent, marketing_email_consent, whatsapp_consent
    ) values (
      p->>'full_name',
      coalesce(p->>'business_name', ''),
      p->>'phone_e164',
      p->>'phone_raw',
      lower(p->>'email'),
      coalesce(array(select jsonb_array_elements_text(p->'services')), '{}'),
      coalesce(p->>'challenges', ''),
      coalesce((p->>'source')::public.lead_source, 'website_form'),
      p->>'utm_source', p->>'utm_medium', p->>'utm_campaign', p->>'utm_term', p->>'utm_content',
      p->>'referrer', p->>'landing_page',
      v_key,
      p->>'ip_hash',
      p->>'user_agent',
      coalesce((p->>'marketing_email_consent')::boolean, false),
      coalesce((p->>'whatsapp_consent')::boolean, false)
    )
    returning id, leads.reference into v_id, v_ref;
  exception when unique_violation then
    -- Concurrent duplicate submit: return the winner.
    select l.id, l.reference into v_id, v_ref from public.leads l where l.idempotency_key = v_key;
    return query select v_id, v_ref, false;
    return;
  end;

  for c in select * from jsonb_array_elements(coalesce(p->'consents', '[]'::jsonb)) loop
    insert into public.consent_records (lead_id, consent_type, granted, wording, source, ip_hash)
    values (v_id, c->>'type', (c->>'granted')::boolean, c->>'wording', coalesce(p->>'source', 'website_form'), p->>'ip_hash');
  end loop;

  for j in select * from jsonb_array_elements(coalesce(p->'jobs', '[]'::jsonb)) loop
    insert into public.communication_jobs (lead_id, channel, kind, scheduled_for, idempotency_key, payload)
    values (
      v_id,
      (j->>'channel')::public.comm_channel,
      (j->>'kind')::public.comm_kind,
      coalesce((j->>'scheduled_for')::timestamptz, now()),
      v_id::text || ':' || (j->>'kind') || ':' || (j->>'channel'),
      coalesce(j->'payload', '{}'::jsonb)
    )
    on conflict (idempotency_key) do nothing;
  end loop;

  insert into public.communication_logs (lead_id, channel, direction, status, summary)
  values (v_id, 'other', 'inbound', 'received', 'Enquiry received via ' || coalesce(p->>'source', 'website_form'));

  return query select v_id, v_ref, true;
end;
$$;

revoke all on function public.submit_enquiry(jsonb) from public, anon, authenticated;
grant execute on function public.submit_enquiry(jsonb) to service_role;

-- claim_due_jobs: atomically marks due pending jobs as processing so parallel workers never double-send.
-- Jobs stuck in "processing" for over 10 minutes (crashed worker) are reclaimed.
create or replace function public.claim_due_jobs(p_limit int default 20, p_lead uuid default null)
returns setof public.communication_jobs
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  update public.communication_jobs j
     set status = 'processing', locked_at = now(), attempts = j.attempts + 1
   where j.id in (
     select id from public.communication_jobs
      where ((status = 'pending' and scheduled_for <= now())
             or (status = 'processing' and locked_at < now() - interval '10 minutes'))
        and attempts < max_attempts
        and (p_lead is null or lead_id = p_lead)
      order by scheduled_for
      limit greatest(1, least(p_limit, 100))
      for update skip locked
   )
  returning j.*;
end;
$$;

revoke all on function public.claim_due_jobs(int, uuid) from public, anon, authenticated;
grant execute on function public.claim_due_jobs(int, uuid) to service_role;

-- Dashboard metrics computed in the database from real rows (admin only via RLS-aware SECURITY INVOKER).
create or replace function public.crm_metrics(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with cohort as (
    select * from public.leads where archived_at is null and created_at >= p_from and created_at < p_to
  ),
  all_active as (
    select * from public.leads where archived_at is null
  )
  select jsonb_build_object(
    'total', (select count(*) from cohort),
    'by_status', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from cohort group by status) s), '{}'::jsonb),
    'won', (select count(*) from cohort where status = 'won'),
    'lost', (select count(*) from cohort where status = 'lost'),
    'overdue_followups', (
      (select count(*) from all_active where follow_up_at < now() and status not in ('won', 'lost'))
      + (select count(*) from public.follow_up_reminders r where r.completed_at is null and r.due_at < now())
    ),
    'by_source', coalesce((select jsonb_object_agg(source, n) from (select source, count(*) n from cohort group by source) s), '{}'::jsonb),
    'by_service', coalesce((select jsonb_object_agg(svc, n) from (select unnest(services) svc, count(*) n from cohort group by 1) s), '{}'::jsonb),
    'by_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', d, 'n', n) order by d)
      from (select (created_at at time zone 'Asia/Kolkata')::date d, count(*) n from cohort group by 1) s
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.crm_metrics(timestamptz, timestamptz) from public, anon;
grant execute on function public.crm_metrics(timestamptz, timestamptz) to authenticated, service_role;
