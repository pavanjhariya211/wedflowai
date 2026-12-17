#!/usr/bin/env bash
# Run every migration and every supabase/tests/*.sql file against a throwaway local
# PostgreSQL cluster with a stub of Supabase's auth schema and default grants.
# Nothing touches the live project. Needs PostgreSQL 15+ binaries (initdb, pg_ctl, psql).
#   scripts/local-db-test.sh            # all tests
#   PG_BIN=/usr/lib/postgresql/16/bin scripts/local-db-test.sh
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
PG_BIN="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
[ -x "$PG_BIN/initdb" ] || { echo "PostgreSQL binaries not found; set PG_BIN." >&2; exit 2; }
work="$(mktemp -d)"; port="${PGPORT_LOCAL:-55432}"
owner="$(id -un)"
run_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
if [ "$(id -u)" = 0 ]; then chown postgres "$work"; owner=postgres; fi
cleanup() { run_pg "'$PG_BIN/pg_ctl' -D '$work/data' -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$work"; }
trap cleanup EXIT
run_pg "'$PG_BIN/initdb' -A trust -U $owner -D '$work/data'" >/dev/null
run_pg "'$PG_BIN/pg_ctl' -D '$work/data' -o '-p $port -k $work -c listen_addresses=' -l '$work/log' -w start" >/dev/null
psql() { "$PG_BIN/psql" -h "$work" -p "$port" -U "$owner" -d postgres -v ON_ERROR_STOP=1 -q "$@"; }

psql <<'SQL'
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users(id uuid primary key, email text, created_at timestamptz default now(),
 last_sign_in_at timestamptz, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as
 $$ select nullif(current_setting('request.jwt.claims',true)::jsonb->>'sub','')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as
 $$ select coalesce(current_setting('request.jwt.claims',true),'{}')::jsonb $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;
-- Supabase's defaults: new public tables and functions are granted to the API roles.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
SQL
for f in "$root"/supabase/migrations/*.sql; do psql -f "$f"; done
echo "Applied $(ls "$root"/supabase/migrations/*.sql | wc -l) migrations."
# Tests share fixtures in one transaction, in the same order as scripts/database.py --test.
{ echo 'begin;'; cat "$root/supabase/tests/workspaces.sql";
  for t in "$root"/supabase/tests/*.sql; do [ "$(basename "$t")" = workspaces.sql ] || { echo 'reset role;'; cat "$t"; }; done
  echo 'rollback;'; } > "$work/all.sql"
psql -f "$work/all.sql" >/dev/null
echo "All database tests passed."
