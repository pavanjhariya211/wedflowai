# Android APK and Play Store bundle

The **Android APK** workflow (`.github/workflows/android-apk.yml`) runs on every push to `main`
and can be started by hand from the Actions tab (Run workflow). It:

1. runs `expo prebuild` and `./gradlew assembleRelease` (arm64-v8a, armeabi-v7a and x86_64),
2. installs the APK on an Android 14 emulator, opens it and the sample wedding (`wedflow://demo`),
   and fails if the app crashes,
3. also opens an email link (`https://wedflowai.netlify.app/auth/callback?...`) to check it lands in the app,
4. uploads `wedflow.apk`, the Play Store bundle `wedflow.aab`, screenshots, the App Links state and the device log to the draft release
   **android-latest** (Releases page; drafts are visible only to repository collaborators)
   and to the run's artifacts.

The APK talks to the live Supabase project using the public publishable key, like the website.
`versionCode` is the workflow run number, so each new APK installs over the previous one.

## Signing

Without signing secrets the APK is signed with a throwaway debug key. That is fine for testing,
but Android refuses an update signed with a different key, so before handing the app to real
users add these repository secrets (Settings > Secrets and variables > Actions):

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 wedflow-release.keystore` |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password |
| `ANDROID_KEY_ALIAS` | `wedflow` |
| `ANDROID_KEY_PASSWORD` | key password |

The keystore and passwords are kept outside the repository. Losing them means no app update can
ever install over existing copies (and on Google Play, the upload key must be reset). Keep a backup.
Moving from the debug key to the release key needs one uninstall and reinstall on each test phone.

## Email and invitation links (Android App Links)

The app asks Supabase to send email links to `https://wedflowai.netlify.app/auth/callback` and
invitations use `https://wedflowai.netlify.app/join#invite=...`. `app.json` declares these paths
with `autoVerify`, and the website serves `public/.well-known/assetlinks.json`, so Android opens
them straight in the app. That URL is already allowed in Supabase Auth (it is the website's own
callback), so no dashboard change is needed.

`assetlinks.json` must list the SHA-256 of every key that signs installed copies:

- the upload/release key in GitHub secrets (already listed), used by the sideloaded APK;
- **Google Play's app signing key**, which re-signs copies installed from Play. Copy it from
  Play Console > Test and release > App integrity > App signing key certificate, add it to the
  list, and merge. Until then Play-installed copies open the link in the browser, where the
  callback page offers an "Open the Wedflow app" button that finishes sign-in in the app.

## Google Play

Upload `wedflow.aab` from the draft release. Store listing text, Data safety answers and the
closed-testing steps are in `docs/play-store.md`.

## Known gaps

- Supabase's built-in email sender only delivers to the project's own team members (2 an hour).
  Real testers get no sign-up or reset email until custom SMTP is set up: see `docs/play-store.md`.
