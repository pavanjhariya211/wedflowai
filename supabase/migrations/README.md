# Development migrations

Three Phase 2 migrations define weddings, family scopes, invitations, ceremonies,
authorization and explicit sharing/withdrawal. See docs/database-schema.md.

The cloud-only runner uses the secure SUPABASE_ACCESS_TOKEN binding:

- `python scripts/database.py --test`: validates pending SQL plus adversarial RLS
  fixtures inside BEGIN/ROLLBACK. No permanent fixtures remain.
- `python scripts/database.py --apply`: applies pending reviewed development SQL
  atomically, records checksums and requests a PostgREST schema reload.

The runner needs SUPABASE_PROJECT_REF (or EXPO_PUBLIC_SUPABASE_URL) and refuses
the live project unless --allow-production is passed. See docs/dev-database.md.

Do not edit already applied SQL, reset a database or run these helpers against
production. Append a new migration for subsequent changes. No administrative
credential belongs in the mobile app or a committed environment file.

Local testing without any Supabase project: `scripts/local-db-test.sh` starts a throwaway
PostgreSQL cluster (15 or newer) with a stub of Supabase's `auth` schema and default grants,
applies every migration and runs every `supabase/tests/*.sql` file in one rolled-back
transaction. Run it before any migration is applied to the live project.
