#!/usr/bin/env bash
# Decodes the ANDROID_KEYSTORE_BASE64 secret (in $KEYSTORE_B64) into the given file.
# Tolerates line breaks, Windows CR characters, spaces, surrounding quotes and
# certutil's "-----BEGIN/END CERTIFICATE-----" lines, then checks the keystore opens
# with ANDROID_KEYSTORE_PASSWORD and contains ANDROID_KEY_ALIAS. Never prints the secret.
set -euo pipefail
out="$1"
clean=$(printf '%s' "$KEYSTORE_B64" | sed '/^-----/d' | tr -d ' \r\n\t"'"'")
echo "Keystore secret: ${#KEYSTORE_B64} characters, ${#clean} after cleanup"
bad=$(printf '%s' "$clean" | tr -d 'A-Za-z0-9+/=' | fold -w1 | sort -u | tr -d '\n')
if [ -n "$bad" ]; then
  echo "::error::ANDROID_KEYSTORE_BASE64 contains characters that are not base64: '$bad'. Paste the output of: base64 -w0 wedflow-release.keystore"
  exit 1
fi
if ! printf '%s' "$clean" | base64 -d > "$out" 2>/dev/null; then
  echo "::error::ANDROID_KEYSTORE_BASE64 is not valid base64 (truncated or extra text?)."
  exit 1
fi
echo "Decoded keystore: $(wc -c < "$out") bytes"
if ! keytool -list -keystore "$out" -storepass "$KEYSTORE_PASSWORD" >/dev/null 2>&1; then
  echo "::error::The keystore did not open with ANDROID_KEYSTORE_PASSWORD (wrong password, or the base64 is not the keystore file)."
  exit 1
fi
if ! keytool -list -keystore "$out" -storepass "$KEYSTORE_PASSWORD" -alias "$KEY_ALIAS" >/dev/null 2>&1; then
  echo "::error::ANDROID_KEY_ALIAS was not found in the keystore (expected: wedflow)."
  exit 1
fi
keytool -list -v -keystore "$out" -storepass "$KEYSTORE_PASSWORD" -alias "$KEY_ALIAS" | grep -E "SHA256:"
