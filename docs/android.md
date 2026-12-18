# Android APK

The **Android APK** workflow (`.github/workflows/android-apk.yml`) runs on every push to `main`
and can be started by hand from the Actions tab (Run workflow). It:

1. runs `expo prebuild` and `./gradlew assembleRelease` (arm64-v8a, armeabi-v7a and x86_64),
2. installs the APK on an Android 14 emulator, opens it and the sample wedding (`wedflow://demo`),
   and fails if the app crashes,
3. uploads `wedflow.apk`, two screenshots and the device log to the draft release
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

## Known gaps

- Email links (sign-up confirmation, password reset) point to `wedflow://auth/callback`. That URL
  must be in Supabase Auth > URL Configuration > Redirect URLs, or the link opens the website instead.
  Signing in with email and password in the app works either way.
- Not on Google Play yet: that needs a Play developer account and an `.aab` build (`./gradlew bundleRelease`).
