# Security review, 17 December 2026

Scope: database permissions (RLS and `wf_*` RPCs), the `plan-intake` AI function, web
hosting headers, and the auth flows. Database changes were verified by running every
migration and every `supabase/tests/*.sql` file on a local PostgreSQL 16 with a stub of
Supabase's `auth` schema and Supabase's default grants. Nothing was run against the live project.

## Fixed in this change

| Area | Finding | Fix |
| --- | --- | --- |
| Invitations (high) | A wedding creator could issue two "first admin" invitations for the other family's empty workspace, keep one addressed to themselves, and accept it after that family's real admin joined. That gave them the other family's private ceremonies and tasks. Invitations from an admin who was later demoted or removed also still worked. | Migration `202612170002_invitation_issuer_authority.sql`: `wf_accept_invite` re-checks that the issuer could still issue that invitation at acceptance time. Test: `supabase/tests/invitation_issuer.sql`. |
| Web headers (medium) | No Content-Security-Policy, HSTS or Permissions-Policy. Sessions live in `localStorage`, so any injected script could read and send them anywhere. | `netlify.toml` adds a CSP that only allows scripts, data and images from this site and the Wedflow Supabase project, plus HSTS, Permissions-Policy and COOP. Hashed bundles are cached for a year. |
| Password reset (medium) | Changing the password left every other signed-in device signed in. | `updatePassword` ends all other sessions after the change. |
| AI intake (low) | Model output became task titles with only a length check, so a prompt-injected brief could plant links or phone numbers. | Function names must be letters, spaces and `'&-` only. Anything else is dropped. |
| AI intake (quality) | Network timeouts returned `400 intake_failed`, and any Supabase outage on the quota call reported "workspace access denied". | Upstream failures return `502` with `upstream_unavailable` or `quota_unavailable`. UUIDs are matched exactly. Oversized bodies are refused before they are read. |

## Checked and found sound

- Every table has RLS on. `anon` has no table or function access. `authenticated` has
  `select` only, so all writes go through RPCs, and every RPC checks `auth.uid()` and
  workspace rights. `planner_ai_attempts` and `wf_migrations` are not readable by app roles.
- Invitation tokens are 256-bit, stored only as SHA-256 hashes, bound to the invited
  email, expire after 7 days and travel in the URL fragment.
- Auth uses PKCE only, ignores tokens in URL fragments, and shows friendly errors that do
  not reveal whether an email has an account.
- The OpenAI key stays server-side. Briefs are sent with `store: false`, treated as data,
  constrained by a strict JSON schema and validated again on return. The quota of one call
  per 30 seconds and 20 per day is enforced in the database.

## Needs a decision or a dashboard change (not possible from the repository)

1. **Netlify badge and CSP.** Netlify injects the "Powered by Netlify" badge as an inline
   script, which a strict CSP blocks. The CSP therefore keeps `'unsafe-inline'` in
   `script-src`. The app itself works with the strict policy (checked in Chromium with no
   violations). If the badge is turned off in Netlify (Project configuration > General), remove
   `'unsafe-inline'` from `script-src` for full protection.
2. **Supabase Auth settings.** The 8+ characters, uppercase, number and symbol password rule
   is only fully enforced in the app. In Supabase > Authentication, keep the minimum length at 8
   and turn on leaked-password protection. Leave "required characters" at none, because
   Supabase's symbol option also forces a lowercase letter, which the app does not ask for.
   Keep "Confirm email" on: invitation acceptance relies on the account's email being real.
3. **Dependencies.** `npm audit` reports critical and high issues in build tools only
   (`@expo/cli`, `cross-spawn`, `node-forge`, `ws`, `zod`) and in `react-server-dom-webpack`.
   None of them run on the live site, which is a static export with no React Server Components
   server. The `react-server-dom-webpack` fix needs React 19.3.1, which Expo SDK 58 does not
   pin yet, so take it with the next Expo SDK update instead of forcing it now.
4. **Release.** The new migration must be applied with `python scripts/database.py --test`
   then `--apply` before or together with the app deploy. The app works with or without it.
