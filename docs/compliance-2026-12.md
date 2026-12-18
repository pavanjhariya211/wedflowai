# Launch compliance, December 2026

What Wedflow does to meet Indian law for a public pilot, and what is still open. Not legal
advice: have a lawyer review the Privacy Policy and Terms before a paid plan or a large launch.

Laws in scope: Digital Personal Data Protection Act 2023 and DPDP Rules 2025 (phased in over
18 months from November 2025), Information Technology Act 2000 with the SPDI Rules 2011 and the
Intermediary Guidelines Rules 2021, Consumer Protection Act 2019.

## Built

| Requirement | Where |
| --- | --- |
| Privacy notice in plain language: what, why, who sees it, processors, transfers abroad, retention, rights, grievance contact, Data Protection Board | `/privacy` (`app/privacy.tsx`, text in `src/legal/content.ts`) |
| Terms of Use with acceptable-use rules (IT Rules 3(1)(b)), grievance officer, governing law | `/terms` |
| Affirmative consent at sign-up, unticked by default, with 18+ age confirmation (avoids the DPDP parental-consent regime) | `src/auth/AuthForm.tsx`; recorded in the account's user metadata as `consent` with versions and time (`signUpConsent` in `src/auth/service.ts`) |
| Right to access | Settings › Privacy and your data › Download my data (`wf_export_my_data`) |
| Right to erasure / withdraw consent | Settings › Delete my account (`wf_delete_my_account`); delete a wedding (`wf_delete_wedding`, admins); delete a task (`wf_task_delete`) |
| Right to correction | Existing edit screens |
| AI disclosure and opt-out | Existing notice and switch in the guided planner; policy names OpenAI, no training, 30-day abuse retention |
| Links to the policies before and after sign-in | Sign-in/register footer, Settings |

Migration `202612180001_data_rights.sql`, tests in `supabase/tests/data_rights.sql`.

### What account deletion does

- Deletes: sign-in (`auth.users`, sessions, identities), profile, personal tasks, feedback,
  AI usage rows, every invitation addressed to the person's email.
- Weddings with no other member: deleted in full.
- Weddings others still use: the person's memberships go; shared tasks they owned move to a
  remaining editor of the same space; a remaining member is promoted to space admin and wedding
  admin where needed (preferring someone who already runs a space), and `weddings.creator_id`
  moves to that admin. "Created by" / "changed by" columns become null. Their unused invitations
  are revoked.

## Operator details

In `src/legal/details.ts`, supplied by the founder on 17 Dec 2026: operator Pavan Jhariya,
location Dewas, Madhya Pradesh (no street address, at the founder's request on 18 Dec), Grievance Officer Pavan Jhariya, courts at
Dewas, contact and grievance email airefrd@gmail.com ("for now"; must stay an inbox the
founder reads). Any value written as «…» is shown highlighted as a placeholder.

## Open

- Existing accounts created before 18 Dec 2026 have no recorded consent. Two accounts exist
  (both the team's). If real users sign up before a re-consent prompt exists, add one.
- Breach response plan: DPDP Rules require notice to affected people and the Board (initial
  notice without delay, details within 72 hours). Write a one-page runbook.
- Processor agreements: accept Supabase's and Netlify's DPAs in their dashboards; OpenAI's DPA
  covers API use.
- Supabase project is in Tokyo. Transfers are allowed unless the Government restricts a
  country; moving to Mumbai would also cut latency.
- Grievance SLAs in the policy (24-hour acknowledgement, 15-day resolution) follow the IT Rules;
  the contact inbox must be watched.
- App stores: Google Play requires a web page for account deletion; `/privacy#rights` explains it,
  but a dedicated page may be needed at store submission.
