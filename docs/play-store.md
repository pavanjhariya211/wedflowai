# Google Play launch kit

Everything Play Console asks for, ready to paste. Images are in the project files folder
`play-store/` (also attached to the launch thread). The upload file is `wedflow.aab` on the
draft release **android-latest** (see `docs/android.md`).

## 1. Before the first upload (only Pavan can do these)

1. **Play developer account** (personal, one-time US$25): https://play.google.com/console/signup.
   Identity verification can take a few days, so start it first.
2. **Custom email sender for Supabase** (section 6). Without it, testers cannot sign up:
   Supabase's built-in sender only delivers to the project's own team members, 2 emails an hour.
3. **Reviewer account**: after step 2, create a Wedflow account for Google's reviewers (for
   example `wedflow.review@gmail.com`), confirm it, and create a sample wedding in it. Its email
   and password go into *App content > App access*.
4. **12 testers** with Gmail / Google accounts who will keep the app installed for 14 days.

## 2. Create the app

| Field | Value |
| --- | --- |
| App name | Wedflow: Wedding Planner |
| Default language | English (United Kingdom) – en-GB (or English (India) if offered) |
| App or game | App |
| Free or paid | Free |
| Package (from the bundle) | `com.wedflowai.app` |

Choose **Play App Signing** (the default). Google keeps the app signing key; our keystore in
GitHub secrets becomes the *upload key*. Keep `android-signing/` backed up: losing it means
asking Google for an upload-key reset.

**After the first upload:** copy *Test and release > App integrity > App signing key
certificate > SHA-256* and add it to `public/.well-known/assetlinks.json` (second entry in
`sha256_cert_fingerprints`), then merge. That makes email links open the Play-installed app.

## 3. Store listing

**Short description** (80 max, this is 74):

> Plan your Indian wedding together: tasks, ceremonies and family in one app

**Full description** (4,000 max):

> Wedflow is a calm, shared planner for Indian weddings. One plan for both families: every task,
> every ceremony and everyone helping, in one place.
>
> PLAN IN MINUTES
> Tell Wedflow your date, city and the functions you are having. Write a short brief in your own
> words if you like, and Wedflow suggests a full timeline of tasks with sensible deadlines. Nothing
> is saved until you review and accept it.
>
> EVERY TASK HAS AN OWNER
> See what needs doing, who is doing it and by when. Tick tasks off, add new ones in seconds and
> hand them to a family member. Filter by person, category, ceremony or what is overdue.
>
> HALDI TO RECEPTION ON ONE TIMELINE
> Add each function with its date, time and venue. Your ceremonies and every task deadline sit
> on one timeline, so nothing clashes and nothing is forgotten.
>
> BOTH FAMILIES, ONE PLAN
> Invite parents, siblings and cousins by email. Everyone signs in with their own account, and
> you choose who can edit, who can only view, and who can manage the wedding.
>
> HOME SHOWS WHAT MATTERS NEXT
> A countdown to the big day, how much is done, and the next few small steps that need you.
>
> PRIVATE BY DESIGN
> No ads, no tracking, no selling of data. Download everything Wedflow holds about you, or delete
> your account, at any time from Settings.
>
> Wedflow is free during the pilot. It also works in your browser at wedflowai.netlify.app.

| Asset | File (in `play-store/`) | Play requirement |
| --- | --- | --- |
| App icon | `app-icon-512.png` | 512 x 512 PNG |
| Feature graphic | `feature-graphic-1024x500.png` | 1024 x 500 |
| Phone screenshots | `phone-1-home.png` … `phone-6-welcome.png` | 2 to 8, 1080 x 1920 |

Screenshots are from the real app with a sample wedding (local fake data, no real users).
Tablet screenshots are optional; skip them (the app is phone-first).

| Store settings | Value |
| --- | --- |
| Category | Lifestyle (alternative: Events) |
| Tags | Wedding planner, Event planning, To-do list |
| Contact email | airefrd@gmail.com |
| Website | https://wedflowai.netlify.app |
| Privacy policy | https://wedflowai.netlify.app/privacy |

## 4. App content (Policy > App content)

- **Privacy policy:** https://wedflowai.netlify.app/privacy
- **App access:** "All or some functionality is restricted" → add the reviewer account from
  step 1.3. Instructions: "Sign in with the email and password below. The account already has a
  sample wedding. A public sample is also at Sign in > See a sample wedding first."
- **Ads:** No, the app does not contain ads.
- **Content rating (IARC questionnaire):** category *All other app types* (or *Utility,
  Productivity, Communication or Other*). Answer **No** to violence, sexuality, language,
  controlled substances, gambling and horror. *Users can interact or exchange content*: **Yes**
  (invited family members see a shared wedding plan; no public chat or open profiles).
  *Shares user location*: No. *Digital purchases*: No. Expected rating: Everyone / 3+ (with the
  "Users interact" note).
- **Target audience:** 18 and over only (the Terms require 18+). Not designed for children.
- **News app:** No. **Government app:** No. **Financial features:** None.
  **Health:** None. **COVID-19 tracing:** No.
- **Data safety:** see section 5.
- **Account deletion URL:** https://wedflowai.netlify.app/delete-account

## 5. Data safety answers

Top questions:

- Does your app collect or share any required user data types? **Yes**
- Is all user data encrypted in transit? **Yes** (HTTPS only)
- Do you provide a way for users to request that their data is deleted? **Yes** (in-app
  Settings > Delete my account, and the deletion URL above)
- Account creation: **Username/email and password**. Delete account URL as above.
- Independent security review: No.

Data types collected (none are *shared*: Supabase, Netlify and OpenAI act as service
providers processing data for Wedflow, which Play does not count as sharing):

| Category > type | Collected | Optional? | Purposes |
| --- | --- | --- | --- |
| Personal info > Name | Yes | Required | App functionality, Account management |
| Personal info > Email address | Yes | Required | App functionality, Account management, Developer communications (only if the user ticks "contact me" on feedback) |
| Personal info > User IDs | Yes | Required | App functionality, Account management |
| App activity > Other user-generated content (wedding plans, tasks, notes, feedback) | Yes | Required | App functionality |
| App activity > Other actions (times AI planning was used, kept 2 days for fair-use limits) | Yes | Optional | App functionality, Fraud prevention, security and compliance |

Not collected: location, contacts, photos, files, audio, calendar, financial info, health,
messages, web browsing, device or other IDs, crash logs, diagnostics, installed apps.

Notes for the form: the planning brief is processed by OpenAI only when "AI brief
interpretation" is on and is not stored; it counts under user-generated content above and is
*processed ephemerally*. Collection is not optional for name and email because they are needed
for an account.

## 6. Custom email sender (fixes sign-up emails)

Supabase's built-in sender only mails the project's own team members, 2 an hour
([Supabase docs](https://supabase.com/docs/guides/auth/auth-smtp)). Testers and reviewers
will get "could not send the email" until this is done. No domain is needed for option A.

**Option A, quickest (free, about 500 emails a day): Gmail SMTP from airefrd@gmail.com**

1. Sign in to airefrd@gmail.com, turn on 2-Step Verification
   (https://myaccount.google.com/signinoptions/two-step-verification).
2. Create an app password at https://myaccount.google.com/apppasswords (name it "Supabase").
   Copy the 16 characters.
3. Supabase dashboard > project **kyoabyflvstsvvenmcot** > Authentication > Emails >
   SMTP Settings > *Enable custom SMTP*:
   - Sender email: `airefrd@gmail.com`, Sender name: `Wedflow`
   - Host: `smtp.gmail.com`, Port: `465`
   - Username: `airefrd@gmail.com`, Password: the app password
4. Authentication > Rate Limits: set *emails sent per hour* to 30 (or more).
5. Test: create an account in the app with a new email address; the confirmation should arrive
   within a minute (check spam the first time).

**Option B, better for a public launch: Brevo (free 300 a day) or Resend with your own domain.**
Needs a domain you own (about ₹800 a year) so emails come from e.g. `hello@wedflow.in` and do not
land in spam. Same SMTP fields, with the provider's host and key.

Also check *Authentication > URL Configuration*: Site URL `https://wedflowai.netlify.app`, and
add `https://wedflowai.netlify.app/**` and `wedflow://**` to Redirect URLs (harmless, and covers
older test builds).

## 7. Closed test (12 testers, 14 days)

Required for personal developer accounts created after 13 Nov 2023
([Play Console Help](https://support.google.com/googleplay/android-developer/answer/14151465)).

1. Test and release > Testing > **Closed testing** > Create track (name: "Family pilot").
2. Testers: create an email list with at least **12 Gmail addresses** (aim for 15 to 20; people
   drop out and only those who stay opted in for 14 days in a row count).
3. Create a release, upload `wedflow.aab`, release name `0.1.0 (N)`, notes: "First family pilot."
4. Countries: India (add others if testers live abroad).
5. Send review. After approval (hours to a few days), copy the **opt-in link** and send it to
   testers with the message below.
6. Each tester must open the opt-in link, tap *Become a tester*, install from Play, and keep it
   installed. Ask them to open it a few times a week and use Send feedback in the app.
7. Ship at least one update during the 14 days (fixes from feedback): Google asks about it.
8. On day 15: Dashboard > **Apply for production**. It asks how you recruited testers, what
   feedback you got, what you changed, who the app is for and expected first-year installs.
   Review usually takes up to 7 days.

Message to testers:

> Hi! I'm launching Wedflow, a wedding planner for Indian families, on Google Play and need
> testers for two weeks. 1) Open this link on your Android phone and tap "Become a tester":
> <opt-in link>. 2) Install Wedflow from the Play Store link on that page. 3) Keep it installed for
> at least 14 days and try it a few times (create a sample wedding, add tasks, invite me).
> Feedback is welcome through Settings > Send feedback. Thank you!

## 8. Each later release

Every push to `main` builds a new signed `.aab` with a higher versionCode (the workflow run
number). Download it from the **android-latest** draft release and upload it to the track.
