-- Supabase-like roles for a local stack (PostgREST + Supabase Auth). Local development only.
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role authenticator login password 'local-authenticator' noinherit;
grant anon, authenticated, service_role to authenticator;
create role supabase_auth_admin login password 'local-auth-admin' createrole;
create schema auth authorization supabase_auth_admin;
alter role supabase_auth_admin set search_path = auth;
grant create on database postgres to supabase_auth_admin;
create extension if not exists pgcrypto;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
