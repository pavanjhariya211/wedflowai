#!/usr/bin/env bash
# Installs the APK on a running emulator, opens it, and fails if the app crashes.
# Screenshots and the app's log go next to the APK in the given folder.
set -u
out="$1"; pkg=com.wedflowai.app
adb install -r "$out/wedflow.apk" || exit 1
adb logcat -c
adb shell monkey -p "$pkg" -c android.intent.category.LAUNCHER 1
sleep 30
adb exec-out screencap -p > "$out/screen-launch.png"
pid=$(adb shell pidof "$pkg" | tr -d '\r')
adb logcat -d > "$out/logcat.txt"
grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|Exception)" "$out/logcat.txt" > "$out/errors.txt" || true
# Open the public sample wedding so the screenshot shows real screens, not only sign-in.
adb shell am start -a android.intent.action.VIEW -d "wedflow://demo" "$pkg"
sleep 15
adb exec-out screencap -p > "$out/screen-demo.png"
# An email link (https App Link) must open the in-app callback screen. A fake code shows the
# "fresh link" message; the point is that the route opens inside the app and nothing crashes.
adb shell am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE \
  -d "https://wedflowai.netlify.app/auth/callback?code=smoke-test" "$pkg"
sleep 10
adb exec-out screencap -p > "$out/screen-email-link.png"
# Informational: whether Android verified the website's assetlinks.json for this signing key.
adb shell pm verify-app-links --re-verify "$pkg" || true
sleep 5
adb shell pm get-app-links "$pkg" > "$out/app-links.txt" 2>&1 || true
cat "$out/app-links.txt"
pid2=$(adb shell pidof "$pkg" | tr -d '\r')
adb logcat -d > "$out/logcat.txt"
grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|Exception)" "$out/logcat.txt" > "$out/errors.txt" || true
cat "$out/errors.txt"
if [ -z "$pid" ] || [ -z "$pid2" ] || grep -q "FATAL EXCEPTION" "$out/errors.txt"; then
  echo "App is not running or crashed"; exit 1
fi
echo "App launched and stayed up (pid $pid2)"
