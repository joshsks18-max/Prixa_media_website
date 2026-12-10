-- Row-level security and constraint tests. Each block raises an exception on failure.
\set admin_id '00000000-0000-0000-0000-0000000000a1'
\set other_id '00000000-0000-0000-0000-0000000000b2'

insert into auth.users (id, email) values (:'admin_id', 'owner@example.com'), (:'other_id', 'intruder@example.com');
insert into public.admin_profiles (id, email) values (:'admin_id', 'owner@example.com');

-- Seed a lead as the service role (how the public enquiry API writes).
set role service_role;
insert into public.leads (full_name, phone_e164, email, services, challenges, idempotency_key)
values ('Test Person', '+919876543210', 'test@example.com', '{"Web Development"}', 'We need a better website.', '11111111-1111-1111-1111-111111111111');
reset role;

-- 1. anon cannot read or write leads
set role anon;
do $$ begin
  begin
    perform count(*) from public.leads;
    raise exception 'FAIL: anon could select leads';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.leads (full_name, phone_e164, email) values ('x y', '+919876543210', 'a@b.co');
    raise exception 'FAIL: anon could insert leads';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- 2. authenticated non-admin sees nothing and cannot write
set role authenticated;
select set_config('request.jwt.claim.sub', :'other_id', false);
do $$ declare n int; begin
  select count(*) into n from public.leads;
  if n <> 0 then raise exception 'FAIL: non-admin saw % leads', n; end if;
  begin
    insert into public.leads (full_name, phone_e164, email) values ('x y', '+919876543210', 'a@b.co');
    raise exception 'FAIL: non-admin inserted a lead';
  exception when insufficient_privilege then null; end;
  update public.leads set status = 'won';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: non-admin updated leads'; end if;
  begin
    insert into public.admin_profiles (id, email) values (auth.uid(), 'intruder@example.com');
    raise exception 'FAIL: user promoted themselves to admin';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- 3. admin can read and update; status history is recorded by trigger
set role authenticated;
select set_config('request.jwt.claim.sub', :'admin_id', false);
do $$ declare n int; lid uuid; begin
  select count(*), min(id::text)::uuid into n, lid from public.leads;
  if n <> 1 then raise exception 'FAIL: admin saw % leads', n; end if;
  update public.leads set status = 'contacted' where id = lid;
  select count(*) into n from public.lead_status_history where lead_id = lid;
  if n <> 2 then raise exception 'FAIL: expected 2 status history rows, got %', n; end if;
  if (select last_contacted_at from public.leads where id = lid) is null then
    raise exception 'FAIL: last_contacted_at not set when status moved past new';
  end if;
  insert into public.lead_notes (lead_id, body, author_id) values (lid, 'Called, interested.', auth.uid());
  insert into public.follow_up_reminders (lead_id, due_at, created_by) values (lid, now() + interval '1 day', auth.uid());
end $$;
reset role;

-- 4. blog visibility: anon sees only published posts that are due
set role service_role;
update public.blog_posts set status = 'published', published_at = now() - interval '1 hour'
  where slug = 'five-business-processes-you-can-automate';
update public.blog_posts set status = 'published', published_at = now() + interval '7 days'
  where slug = 'what-makes-a-business-website-convert-visitors-into-customers';
reset role;
set role anon;
do $$ declare n int; begin
  select count(*) into n from public.blog_posts;
  if n <> 1 then raise exception 'FAIL: anon saw % posts (expected 1 published + due)', n; end if;
  select count(*) into n from public.blog_categories;
  if n <> 5 then raise exception 'FAIL: expected 5 categories, got %', n; end if;
  begin
    update public.blog_posts set title = 'hacked';
    raise exception 'FAIL: anon could update posts';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- 5. all five drafts were seeded as drafts (before the publish above)
do $$ declare n int; begin
  select count(*) into n from public.blog_posts;
  if n <> 5 then raise exception 'FAIL: expected 5 seeded posts, got %', n; end if;
end $$;

-- 6. idempotency key is unique
set role service_role;
do $$ begin
  begin
    insert into public.leads (full_name, phone_e164, email, idempotency_key)
    values ('Dup Person', '+919876543210', 'dup@example.com', '11111111-1111-1111-1111-111111111111');
    raise exception 'FAIL: duplicate idempotency key accepted';
  exception when unique_violation then null; end;
end $$;

-- 7. constraints reject bad data
do $$ begin
  begin
    insert into public.leads (full_name, phone_e164, email) values ('Bad Phone', '98765', 'x@y.co');
    raise exception 'FAIL: invalid phone accepted';
  exception when check_violation then null; end;
  begin
    insert into public.blog_posts (slug, title, status) values ('Bad Slug!', 'Title here', 'draft');
    raise exception 'FAIL: invalid slug accepted';
  exception when check_violation then null; end;
  begin
    insert into public.blog_posts (slug, title, status) values ('no-date', 'Title here', 'published');
    raise exception 'FAIL: published post without date accepted';
  exception when check_violation then null; end;
end $$;

-- 8. rate limiter: service role only, and enforces the max
do $$ declare ok boolean; i int; begin
  for i in 1..3 loop
    ok := public.rate_limit_hit('test', 'k1', 60, 3);
    if not ok then raise exception 'FAIL: rate limit blocked hit %', i; end if;
  end loop;
  if public.rate_limit_hit('test', 'k1', 60, 3) then raise exception 'FAIL: rate limit allowed 4th hit'; end if;
end $$;
reset role;
set role anon;
do $$ begin
  begin
    perform public.rate_limit_hit('test', 'k2', 60, 3);
    raise exception 'FAIL: anon could call rate_limit_hit';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

select 'rls_test passed' as result;
