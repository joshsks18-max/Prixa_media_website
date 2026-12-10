-- Hardening from the Supabase security advisor.
-- Fixed search_path on the updated_at trigger function.
alter function public.set_updated_at() set search_path = public;
-- Trigger function: never needs to be callable through the API (triggers fire regardless).
revoke all on function public.record_lead_status_change() from public, anon, authenticated;
-- Signed-out visitors never need the admin check; signed-in users do (RLS policies call it).
revoke execute on function public.is_admin() from anon;
-- rate_limit_events intentionally has RLS on and no policies: only the service role touches it.
