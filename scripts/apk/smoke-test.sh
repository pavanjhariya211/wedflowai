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
pid2=$(adb shell pidof "$pkg" | tr -d '\r')
adb logcat -d > "$out/logcat.txt"
grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|Exception)" "$out/logcat.txt" > "$out/errors.txt" || true
cat "$out/errors.txt"
if [ -z "$pid" ] || [ -z "$pid2" ] || grep -q "FATAL EXCEPTION" "$out/errors.txt"; then
  echo "App is not running or crashed"; exit 1
fi
echo "App launched and stayed up (pid $pid2)"
