-- submit_enquiry + claim_due_jobs tests (runs after rls_test.sql).
set role service_role;
do $$
declare r record; r2 record; n int;
  payload jsonb := jsonb_build_object(
    'idempotency_key', '22222222-2222-2222-2222-222222222222',
    'full_name', 'Priya Raman', 'business_name', 'Raman Clinic', 'phone_e164', '+919843700000', 'phone_raw', '98437 00000',
    'email', 'Priya@Example.com', 'services', jsonb_build_array('Personal Branding', 'Digital Marketing'),
    'challenges', 'We want more patient bookings.', 'source', 'website_form', 'utm_source', 'google',
    'marketing_email_consent', true, 'whatsapp_consent', false,
    'consents', jsonb_build_array(
      jsonb_build_object('type', 'contact', 'granted', true, 'wording', 'I agree...'),
      jsonb_build_object('type', 'marketing_email', 'granted', true, 'wording', 'Send me...'),
      jsonb_build_object('type', 'whatsapp', 'granted', false, 'wording', 'WhatsApp...')),
    'jobs', jsonb_build_array(
      jsonb_build_object('channel', 'email', 'kind', 'enquiry_confirmation'),
      jsonb_build_object('channel', 'email', 'kind', 'followup_1', 'scheduled_for', (now() + interval '2 days')::text))
  );
begin
  select * into r from public.submit_enquiry(payload);
  if not r.created then raise exception 'FAIL: first submit not created'; end if;
  if r.reference !~ '^PM-\d+$' then raise exception 'FAIL: bad reference %', r.reference; end if;
  if (select email from public.leads where id = r.lead_id) <> 'priya@example.com' then raise exception 'FAIL: email not lowercased'; end if;

  select * into r2 from public.submit_enquiry(payload);
  if r2.created or r2.lead_id <> r.lead_id then raise exception 'FAIL: duplicate submit created a new lead'; end if;

  select count(*) into n from public.consent_records where lead_id = r.lead_id;
  if n <> 3 then raise exception 'FAIL: expected 3 consent records, got %', n; end if;
  select count(*) into n from public.communication_jobs where lead_id = r.lead_id;
  if n <> 2 then raise exception 'FAIL: expected 2 jobs, got %', n; end if;

  -- Only the due job is claimed; a second claim gets nothing (no double send).
  select count(*) into n from public.claim_due_jobs(10, r.lead_id);
  if n <> 1 then raise exception 'FAIL: expected 1 claimed job, got %', n; end if;
  select count(*) into n from public.claim_due_jobs(10, r.lead_id);
  if n <> 0 then raise exception 'FAIL: job claimed twice'; end if;
end $$;
reset role;

set role anon;
do $$ begin
  begin
    perform public.submit_enquiry('{}'::jsonb);
    raise exception 'FAIL: anon could call submit_enquiry';
  exception when insufficient_privilege then null; end;
  begin
    perform public.crm_metrics(now() - interval '30 days', now());
    raise exception 'FAIL: anon could call crm_metrics';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Admin metrics come from real rows.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
do $$ declare m jsonb; begin
  m := public.crm_metrics(now() - interval '1 day', now() + interval '1 minute');
  if (m->>'total')::int <> 2 then raise exception 'FAIL: metrics total %', m->>'total'; end if;
  if (m->'by_service'->>'Personal Branding')::int <> 1 then raise exception 'FAIL: by_service %', m->'by_service'; end if;
end $$;
reset role;
select 'enquiry_test passed' as result;
