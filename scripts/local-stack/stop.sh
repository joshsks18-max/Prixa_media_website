#!/usr/bin/env bash
HERE="$(cd "$(dirname "$0")" && pwd)"; C="$HERE/.cache"
for p in gateway postgrest auth; do [ -f "$C/$p.pid" ] && kill "$(cat "$C/$p.pid")" 2>/dev/null; rm -f "$C/$p.pid"; done
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
if [ -d "$C/pg/data" ]; then
  if [ "$(id -u)" = "0" ]; then su "${PG_TEST_USER:-claude}" -s /bin/bash -c "$PGBIN/pg_ctl -D $C/pg/data -m fast stop"; else "$PGBIN/pg_ctl" -D "$C/pg/data" -m fast stop; fi
fi
