# Separate dev database

WedFlowAI has one Supabase project, `kyoabyflvstsvvenmcot`, which is also the
live site's database. Every "development" migration and smoke test runs against
it. As of December 2026 there are no real users, so working on live is an
accepted choice for now. Set up the dev project below before the first real
users arrive; nothing in the repo requires it today.

## What the repo now enforces

- `scripts/database.py`, `scripts/smoke-wedding-api.py` and `scripts/smoke-ui.py`
  have no default project. They read `SUPABASE_PROJECT_REF`, or the host of
  `EXPO_PUBLIC_SUPABASE_URL`. If both are set they must match.
- They refuse the live project unless you pass `--allow-production`. Refusal
  happens before any network request.
- `netlify/functions/plan-intake.ts` accepts any `https://<ref>.supabase.co`
  project from env (it was pinned to live), and accepts
  `https://*--wedflowai.netlify.app` browser origins only when
  `WF_ALLOW_PREVIEW_ORIGINS=true`. Production never sets that flag.

The production list lives in `PRODUCTION_PROJECT_REFS` in
`scripts/supabase_target.py`. Add any future production project there.

Working on live today (no users yet):

```sh
export SUPABASE_PROJECT_REF=kyoabyflvstsvvenmcot
python3 scripts/database.py --test --allow-production
python3 scripts/database.py --apply --allow-production
```

**Limit of this guard:** `SUPABASE_ACCESS_TOKEN` is a personal access token that
reaches every project in your account. The scripts are the only thing stopping
a dev run from touching live. Do not run ad-hoc SQL with that token.

## Cost

Supabase Free allows 2 active projects, so live + dev fits if the organisation
is on Free. Free projects pause after 1 week with no activity; you can unpause
them from the dashboard, and a paused project doesn't count toward the limit.
Free limits are 500 MB database, 50,000 monthly active users and 5 GB egress.

If the organisation is on Pro, each extra project is billed for its compute,
from about $10/month (Micro), because the $10 compute credit covers only one
project. To keep dev free in that case, create it in a separate Free
organisation.

Check current numbers at https://supabase.com/pricing before deciding.

Note: if the live project is itself on Free, it can also pause after a quiet
week. That is a production risk independent of this change.

## 1. Create the dev project (needs your Supabase login)

1. Open https://supabase.com/dashboard and click **New project**.
2. Organisation: the Free one (see Cost). Name: `wedflowai-dev`.
3. Database password: generate one and store it in your password manager. The
   scripts don't need it.
4. Region: **Northeast Asia (Tokyo)**, same as live, so behaviour matches.
5. Click **Create new project** and wait for it to finish.
6. Copy the **project ref** from the URL
   (`https://supabase.com/dashboard/project/<ref>`). It is 20 lowercase letters/digits.
7. **Project Settings → API Keys**: copy the **publishable** key
   (`sb_publishable_...`). Never copy the secret/service_role key anywhere.

### Auth settings to copy from live

Open the live project's **Authentication** pages side by side with the dev one.

- **URL Configuration → Site URL**: `http://localhost:8081`.
- **URL Configuration → Redirect URLs**: add
  - `http://localhost:8081/auth/callback`
  - `https://*--wedflowai.netlify.app/auth/callback` (Deploy Previews / branch deploys)
  - `wedflow://auth/callback` and any other native callback that live has.
- **Sign In / Providers → Email**: match live (confirm email on/off, etc.).
- Email: the built-in sender is rate-limited to a few emails per hour, which is
  fine for dev. Don't reuse live's custom SMTP unless you want dev mail sent
  from the production domain.

## 2. Apply the 6 migrations to dev

Run on your own computer (the cloud sandbox blocks `*.supabase.co`). Use a
personal access token from https://supabase.com/dashboard/account/tokens.

```sh
export SUPABASE_PROJECT_REF=<dev-ref>
export EXPO_PUBLIC_SUPABASE_URL=https://<dev-ref>.supabase.co
export EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<dev key>
export SUPABASE_ACCESS_TOKEN=<personal access token>

python3 scripts/database.py --test    # should print "Target ... (non-production)" then PASS
python3 scripts/database.py --apply   # "Applied 6 development migration(s)..."
python3 scripts/database.py --apply   # again: "All migrations already applied..."
python3 scripts/smoke-wedding-api.py  # creates and deletes temporary users on DEV
```

If any command prints `Refusing to run against the LIVE project`, your env still
points at live. Fix it; don't add the flag.

## 3. Point local development at dev

Create `.env` (git-ignored) in the repo root:

```
EXPO_PUBLIC_SUPABASE_URL=https://<dev-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<dev key>
```

Restart Expo (`npm start`). Sign up a fresh account; live accounts don't exist in dev.

## 4. Point Netlify Deploy Previews at dev

Netlify → the `wedflowai` site → **Site configuration → Environment variables**.
Per-deploy-context values work on every plan; only "scopes" need Pro.

For `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`:

1. Click the variable → **Edit** → choose **Different value for each deploy context**.
2. **Production**: keep the current live value.
3. **Deploy Previews**, **Branch deploys**, **Local development**: the dev value.
4. Save.

Add a new variable `WF_ALLOW_PREVIEW_ORIGINS`:

- **Production**: leave empty.
- **Deploy Previews** and **Branch deploys**: `true`.

`OPENAI_API_KEY`: give previews their own key with a low spend limit, or leave
the preview value empty so the planner uses its rules-based fallback.

Then open a PR (or click **Retry deploy** on an existing preview). In the
preview, open browser dev tools → Network and confirm requests go to
`<dev-ref>.supabase.co`, not `kyoabyflvstsvvenmcot`.

Until step 4 is done, Deploy Previews use the live database, same as before.

## Known gaps

- Native (Android/iOS) dev builds call the production planner function
  (`src/planning/ai-service.ts`). A dev account's token is rejected there, so
  the planner falls back to rules. No data reaches live.
- Invitation links always use `https://wedflowai.netlify.app/join`
  (`src/wedding/invitation-link.ts`). To test invites on a preview, change the
  host in the link to the preview URL before opening it.
- `scripts/smoke-ui.py` forwards the AI step to production by default. For a dev
  run set `WF_PLAN_INTAKE_ORIGIN=https://deploy-preview-<n>--wedflowai.netlify.app`.
- Schema changes: apply to dev first, test, then apply to live in a deliberate
  release with `--allow-production`, with Pavan's approval.
