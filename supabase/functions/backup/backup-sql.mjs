/**
 * SQL used by the weekly backup. Shared by the Supabase Edge Function (index.ts), the restore script
 * (scripts/restore-backup.mjs) and the restore test (tests/db/backup-restore.mjs).
 */

/** Parents before children, so foreign keys hold while restoring. The restore test fails if a table is missing here. */
export const TABLE_ORDER = [
  "admin_profiles",
  "site_settings",
  "blog_categories",
  "blog_posts",
  "leads",
  "lead_notes",
  "lead_status_history",
  "follow_up_reminders",
  "consent_records",
  "communication_jobs",
  "communication_logs",
  "chatbot_sessions",
  "audit_logs",
];

/** Short-lived visitor counters. Not worth keeping. */
export const EXCLUDED_TABLES = ["rate_limit_events"];

/** Every table in the public schema, read from the database so a new table is never left out silently. */
export const LIST_TABLES_SQL = `select tablename::text as name from pg_tables
  where schemaname = 'public' and tablename not in (${EXCLUDED_TABLES.map((t) => `'${t}'`).join(", ")}) order by 1`;

const ident = (name) => `"${name.replaceAll('"', '""')}"`;

/** One statement, so the whole backup is a single consistent snapshot. Returns one text column, "backup". */
export function exportSql(tables) {
  const parts = tables.map(
    (t) => `'${t.replaceAll("'", "''")}', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from public.${ident(t)} t)`,
  );
  return `select jsonb_build_object(
    'format', 1,
    'taken_at', now(),
    'tables', jsonb_build_object(${parts.join(",\n")}),
    'sequences', (select coalesce(jsonb_object_agg(sequencename, last_value), '{}'::jsonb) from pg_sequences
      where schemaname = 'public' and last_value is not null),
    'users', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', email)), '[]'::jsonb) from auth.users)
  )::text as backup`;
}

/** Row count and checksum of every value in a table. */
export function fingerprintSql(relation) {
  return `select count(*)::int as rows, md5(coalesce(string_agg(to_jsonb(t)::text, E'\\n' order by to_jsonb(t)::text), '')) as hash
    from ${relation} t`;
}

/**
 * Practice restore: loads a table from the backup into a temporary copy with the same columns, checks and unique keys.
 * Run inside a transaction that is always rolled back. $1 is the table's rows as JSON text.
 */
export function practiceSql(table) {
  return {
    create: `create temporary table ${ident(`practice_${table}`)} (like public.${ident(table)} including defaults including constraints including indexes) on commit drop`,
    load: `insert into pg_temp.${ident(`practice_${table}`)} select * from jsonb_populate_recordset(null::public.${ident(table)}, $1::text::jsonb)`,
    live: fingerprintSql(`public.${ident(table)}`),
    practice: fingerprintSql(`pg_temp.${ident(`practice_${table}`)}`),
  };
}

/**
 * SQL that puts a backup into a new, empty project where the migrations have already run.
 * It stops without changing anything if the project already holds enquiries, or if the owner's login does not exist yet.
 */
export function restoreSql(backupText) {
  const backup = JSON.parse(backupText);
  if (backup.format !== 1 || !backup.tables?.leads) throw new Error("This file is not a Prixa backup.");
  const names = Object.keys(backup.tables);
  const order = [...TABLE_ORDER.filter((t) => names.includes(t)), ...names.filter((t) => !TABLE_ORDER.includes(t))];
  // Quote marks that appear nowhere in the data, so customer text can never end the SQL early.
  let tag = "prixa_backup";
  while (backupText.includes(tag)) tag += "_";
  const outer = `do_${tag}`;
  return `begin;
do $${outer}$
declare
  b jsonb := $${tag}$${backupText}$${tag}$::jsonb;
  u record; t text; s record; n bigint;
  tables text[] := array[${order.map((t) => `'${t.replaceAll("'", "''")}'`).join(", ")}];
begin
  if exists (select 1 from public.leads) then
    raise exception 'This database already has enquiries. Restore only into a new, empty project.';
  end if;
  -- The owner gets a new id in a new project. Point every record at the new id.
  for u in select x->>'id' as old_id, lower(x->>'email') as email from jsonb_array_elements(b->'users') x loop
    select id::text into t from auth.users where lower(email) = u.email;
    if t is null then
      raise exception 'Create the login for % first (Authentication, Users, Add user), then run this again.', u.email;
    end if;
    b := replace(b::text, u.old_id, t)::jsonb;
  end loop;
  -- Clear the starter rows the migrations add, children first.
  for i in reverse array_length(tables, 1)..1 loop
    execute format('alter table public.%I disable trigger user', tables[i]);
    execute format('delete from public.%I', tables[i]);
  end loop;
  foreach t in array tables loop
    execute format('insert into public.%I overriding system value select * from jsonb_populate_recordset(null::public.%I, $1)', t, t)
      using b->'tables'->t;
    get diagnostics n = row_count;
    if n <> jsonb_array_length(b->'tables'->t) then raise exception 'Table % is incomplete', t; end if;
    execute format('alter table public.%I enable trigger user', t);
  end loop;
  -- Carry on numbering (PM-1008, ...) from where the backup stopped.
  for s in select key, value from jsonb_each_text(b->'sequences') loop
    if to_regclass(format('public.%I', s.key)) is not null then
      perform setval(format('public.%I', s.key)::regclass, s.value::bigint);
    end if;
  end loop;
end
$${outer}$;
commit;
`;
}
