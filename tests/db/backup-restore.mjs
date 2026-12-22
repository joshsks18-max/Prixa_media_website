/**
 * Full recovery rehearsal with made-up data, run by scripts/test-db.sh: back up one database, rebuild a second one from
 * the migrations, restore into it, and compare every table. Arguments: psql command, repository root.
 */
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { EXCLUDED_TABLES, exportSql, fingerprintSql, LIST_TABLES_SQL, restoreSql, TABLE_ORDER } from "../../supabase/functions/backup/backup-sql.mjs";

const [root, bin, ...conn] = process.argv.slice(2);
const psql = (db, input) => execFileSync(bin, [...conn, "-d", db, "-v", "ON_ERROR_STOP=1", "-qAtX"], { input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
const fail = (m) => {
  throw new Error(`FAIL: ${m}`);
};
const OLD = "00000000-0000-0000-0000-0000000000a1";
const NEW = "00000000-0000-0000-0000-0000000000e5";

// Rows with awkward text, and at least one row in every table.
psql("postgres", `
  insert into public.leads (full_name, phone_e164, email, challenges, services)
    values ('தமிழ் O''Neil', '+919843700001', 'quote@example.com', E'Line 1\\nLine 2 "quoted" $prixa_backup$ $do_prixa_backup$ \\\\ 100%', '{"Web Development"}');
  insert into public.lead_notes (lead_id, body, author_id) select id, 'Called back', '${OLD}' from public.leads limit 1;
  insert into public.follow_up_reminders (lead_id, due_at, created_by) select id, now(), '${OLD}' from public.leads limit 1;
  insert into public.communication_logs (lead_id, channel, status, detail) select id, 'phone', 'done', '{"a": [1, null]}' from public.leads limit 1;
  insert into public.chatbot_sessions (session_hash, message_count) values ('backup-test', 3);
  insert into public.audit_logs (actor_id, action, entity) values ('${OLD}', 'backup.test', 'lead');
`);
const tables = psql("postgres", LIST_TABLES_SQL).split("\n");
const missing = tables.filter((t) => !TABLE_ORDER.includes(t));
if (missing.length) fail(`add ${missing.join(", ")} to TABLE_ORDER in backup-sql.mjs`);
for (const t of tables) if (psql("postgres", `select count(*) from public.${t}`) === "0") fail(`no test rows in ${t}`);

const backup = psql("postgres", exportSql(tables));
if (EXCLUDED_TABLES.some((t) => JSON.parse(backup).tables[t])) fail("an excluded table was backed up");

// A new project: only the migrations have run, and the owner's login has a different id.
psql("postgres", "create database recovered");
psql("recovered", `create schema auth; create table auth.users (id uuid primary key, email text unique);
  create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;`);
for (const f of readdirSync(`${root}/supabase/migrations`).sort()) psql("recovered", `\\i ${root}/supabase/migrations/${f}`);

const refuses = (why, text) => {
  try {
    psql("recovered", restoreSql(backup));
  } catch (e) {
    if (String(e.stderr).includes(text)) return;
    throw e;
  }
  fail(`restore did not stop: ${why}`);
};
refuses("no owner login", "Create the login for");
const users = JSON.parse(backup).users;
psql("recovered", users.map((u, i) => `insert into auth.users values ('${u.id === OLD ? NEW : `00000000-0000-0000-0000-0000000000c${i}`}', '${u.email}');`).join("\n"));
psql("recovered", restoreSql(backup));

// Same rows everywhere once the changed login ids are mapped back.
const idMap = JSON.parse(psql("recovered", "select json_object_agg(lower(email), id) from auth.users"));
const normalise = (text) => users.reduce((s, u) => s.replaceAll(idMap[u.email.toLowerCase()], u.id), text);
const rows = (db, t) => psql(db, `select to_jsonb(t)::text from public.${t} t`).split("\n").map((r) => (db === "recovered" ? normalise(r) : r)).sort().join("\n");
for (const t of tables) if (rows("postgres", t) !== rows("recovered", t)) fail(`${t} differs after the restore\n${rows("postgres", t)}\n---\n${rows("recovered", t)}`);
for (const t of ["leads", "consent_records"]) if (psql("postgres", fingerprintSql(`public.${t}`)) !== psql("recovered", fingerprintSql(`public.${t}`))) fail(`${t} checksum differs`);

// The recovered site keeps working: numbering continues, and status changes are recorded again.
const next = "select nextval('public.lead_reference_seq')";
if (psql("postgres", next) !== psql("recovered", next)) fail("enquiry numbers do not continue");
psql("recovered", "update public.leads set status = 'contacted' where email = 'quote@example.com'");
if (psql("recovered", "select count(*) from public.lead_status_history where to_status = 'contacted'") === "0") fail("triggers were left off");
refuses("database already has enquiries", "already has enquiries");
console.log(`backup and restore passed: ${tables.length} tables identical`);
