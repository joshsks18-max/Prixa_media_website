#!/usr/bin/env bash
# Runs all Supabase migrations against a throwaway local PostgreSQL with a minimal Supabase-like
# environment (anon/authenticated/service_role roles, auth.users, auth.uid()), then runs SQL tests.
# Requires PostgreSQL 15+ binaries (initdb, pg_ctl, psql). Never touches a real Supabase project.
set -euo pipefail

PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d /tmp/prixa-pg.XXXXXX)"
PORT="${PGPORT_TEST:-54329}"
RUN_AS=""
if [ "$(id -u)" = "0" ]; then
  # initdb refuses to run as root; use an unprivileged user if available.
  RUN_AS="${PG_TEST_USER:-claude}"
  chown -R "$RUN_AS" "$TMP"
fi
run() { if [ -n "$RUN_AS" ]; then su "$RUN_AS" -s /bin/bash -c "$*"; else bash -c "$*"; fi; }

cleanup() { run "$PGBIN/pg_ctl -D $TMP/data -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT

run "$PGBIN/initdb -D $TMP/data -U postgres --auth=trust -E UTF8 --no-locale" >/dev/null
run "$PGBIN/pg_ctl -D $TMP/data -o \"-k $TMP -p $PORT -c listen_addresses=''\" -l $TMP/log -w start" >/dev/null

PSQL=("$PGBIN/psql" -h "$TMP" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q -X)

"${PSQL[@]}" -f "$ROOT/tests/db/bootstrap.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "migrate: $(basename "$f")"
  "${PSQL[@]}" -o /dev/null -f "$f"
done
for f in "$ROOT"/tests/db/*_test.sql; do
  echo "test: $(basename "$f")"
  "${PSQL[@]}" -o /dev/null -f "$f"
done
echo "test: backup-restore.mjs"
node "$ROOT/tests/db/backup-restore.mjs" "$ROOT" "$PGBIN/psql" -h "$TMP" -p "$PORT" -U postgres
echo "All database tests passed."
