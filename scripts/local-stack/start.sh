#!/usr/bin/env bash
# Starts a throwaway local Supabase-compatible stack for end-to-end testing of the CRM:
# PostgreSQL + PostgREST + Supabase Auth (GoTrue) + a small gateway on http://127.0.0.1:54321.
# Binaries are downloaded once into .cache/ (official GitHub releases). Nothing here touches a real project.
#
# Usage: bash scripts/local-stack/start.sh   then   source scripts/local-stack/.cache/env.sh
#        ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... to choose the local admin login.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
C="$HERE/.cache"; mkdir -p "$C"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
PGPORT=54329
SECRET="local-dev-jwt-secret-at-least-32-characters-long"
ADMIN_EMAIL="${ADMIN_EMAIL:-owner@example.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-local-admin-password}"
RUN_AS=""; [ "$(id -u)" = "0" ] && RUN_AS="${PG_TEST_USER:-claude}"
run() { if [ -n "$RUN_AS" ]; then su "$RUN_AS" -s /bin/bash -c "$*"; else bash -c "$*"; fi; }

[ -x "$C/postgrest" ] || { curl -sL -o "$C/pgrst.tar.xz" https://github.com/PostgREST/postgrest/releases/download/v12.2.3/postgrest-v12.2.3-linux-static-x64.tar.xz && tar -xJf "$C/pgrst.tar.xz" -C "$C"; }
[ -x "$C/auth/gotrue" ] || { mkdir -p "$C/auth" && curl -sL -o "$C/auth.tgz" https://github.com/supabase/auth/releases/download/v2.180.0/auth-v2.180.0-x86.tar.gz && tar -xzf "$C/auth.tgz" -C "$C/auth"; }

bash "$HERE/stop.sh" >/dev/null 2>&1 || true
rm -rf "$C/pg"; mkdir -p "$C/pg"; [ -n "$RUN_AS" ] && chown -R "$RUN_AS" "$C/pg"
run "$PGBIN/initdb -D $C/pg/data -U postgres --auth=trust -E UTF8 --no-locale" >/dev/null
run "$PGBIN/pg_ctl -D $C/pg/data -o '-p $PGPORT -k $C/pg -c listen_addresses=127.0.0.1' -l $C/pg/log -w start" >/dev/null
PSQL=("$PGBIN/psql" -h 127.0.0.1 -p $PGPORT -U postgres -d postgres -v ON_ERROR_STOP=1 -q -X)
"${PSQL[@]}" -f "$HERE/setup.sql"

cd "$C/auth"
GOTRUE_DB_DRIVER=postgres DATABASE_URL="postgres://supabase_auth_admin:local-auth-admin@127.0.0.1:$PGPORT/postgres?sslmode=disable" \
GOTRUE_JWT_SECRET="$SECRET" GOTRUE_JWT_EXP=3600 GOTRUE_JWT_AUD=authenticated GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated \
GOTRUE_JWT_ADMIN_ROLES=service_role API_EXTERNAL_URL=http://127.0.0.1:54321/auth/v1 GOTRUE_SITE_URL=http://localhost:3100 \
GOTRUE_DISABLE_SIGNUP=true GOTRUE_MAILER_AUTOCONFIRM=true GOTRUE_EXTERNAL_EMAIL_ENABLED=true GOTRUE_API_HOST=127.0.0.1 PORT=54331 \
GOTRUE_DB_MIGRATIONS_PATH="$C/auth/migrations" nohup ./gotrue > "$C/auth.log" 2>&1 &
echo $! > "$C/auth.pid"
for i in $(seq 1 60); do curl -sf http://127.0.0.1:54331/health >/dev/null && break; sleep 0.5; done
cd "$ROOT"

"${PSQL[@]}" -f "$HERE/post-auth.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do "${PSQL[@]}" -o /dev/null -f "$f"; done

cat > "$C/postgrest.conf" <<CONF
db-uri = "postgres://authenticator:local-authenticator@127.0.0.1:$PGPORT/postgres"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "$SECRET"
server-port = 54330
server-host = "127.0.0.1"
CONF
nohup "$C/postgrest" "$C/postgrest.conf" > "$C/postgrest.log" 2>&1 & echo $! > "$C/postgrest.pid"
nohup node "$HERE/gateway.mjs" > "$C/gateway.log" 2>&1 & echo $! > "$C/gateway.pid"
for i in $(seq 1 40); do curl -sf http://127.0.0.1:54330/ >/dev/null && break; sleep 0.5; done

eval "$(node "$HERE/jwt.mjs" "$SECRET")"
# Create the admin user through the Auth admin API, then allow-list it.
UID_JSON=$(curl -s -X POST http://127.0.0.1:54331/admin/users -H "Authorization: Bearer $SERVICE" -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\",\"email_confirm\":true}")
ADMIN_ID=$(node -e "console.log(JSON.parse(process.argv[1]).id||'')" "$UID_JSON")
[ -n "$ADMIN_ID" ] || { echo "Could not create admin user: $UID_JSON"; exit 1; }
"${PSQL[@]}" -c "insert into public.admin_profiles (id, email) values ('$ADMIN_ID', lower('$ADMIN_EMAIL'));"

cat > "$C/env.sh" <<ENV
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
export NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON
export SUPABASE_SERVICE_ROLE_KEY=$SERVICE
export NEXT_PUBLIC_SITE_URL=http://localhost:3100
export PRIXA_DISABLE_PROVIDERS=true
ENV
echo "Local stack ready. Admin: $ADMIN_EMAIL / $ADMIN_PASSWORD"
echo "Run: source $C/env.sh && npm run build && npx next start -p 3100"
