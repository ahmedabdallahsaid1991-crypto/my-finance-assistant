#!/usr/bin/env bash
# Builds the My Finance Assistant Android APK without Gradle.
# Needs: JDK 11+, Android build-tools (aapt2, d8, zipalign, apksigner) and platform android.jar.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/downloads/sdk}}"
BT="${BUILD_TOOLS:-$SDK/android-14}"
PLATFORM_JAR="${PLATFORM_JAR:-$SDK/android-34/android.jar}"
OUT="$HERE/build"
APK_OUT="${APK_OUT:-$ROOT/app/my-finance-assistant.apk}"
# The signing key must live OUTSIDE this repository. Never commit it or its password.
KS="${KS:-$HOME/.mfa-keys/myfinance.jks}"
KS_ALIAS="${KS_ALIAS:-myfinance}"
: "${KS_PASS:?Set KS_PASS (the keystore password) before running this script}"

for f in "$BT/aapt2" "$BT/d8" "$BT/zipalign" "$BT/apksigner" "$PLATFORM_JAR"; do
  [ -e "$f" ] || { echo "missing build tool: $f" >&2; exit 1; }
done

rm -rf "$OUT"; mkdir -p "$OUT/classes" "$OUT/dex" "$ROOT/app"

echo "== aapt2 compile =="
"$BT/aapt2" compile --dir "$HERE/res" -o "$OUT/res.zip"

echo "== aapt2 link =="
"$BT/aapt2" link \
  -o "$OUT/base.apk" \
  -I "$PLATFORM_JAR" \
  --manifest "$HERE/AndroidManifest.xml" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code 5 --version-name "1.4" \
  --auto-add-overlay \
  -R "$OUT/res.zip"

echo "== javac =="
javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath "$PLATFORM_JAR" -classpath "$PLATFORM_JAR" \
  -d "$OUT/classes" $(find "$HERE/java" -name '*.java') 2>&1 | grep -v 'bootstrap class path\|source value 8\|target value 8\|deprecat' || true
[ -f "$OUT/classes/com/ahmedabdallah/myfinance/MainActivity.class" ] || { echo "javac failed" >&2; exit 1; }

echo "== d8 =="
"$BT/d8" --release --lib "$PLATFORM_JAR" --min-api 24 --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')

echo "== package =="
python3 - "$OUT/base.apk" "$OUT/dex/classes.dex" "$OUT/unsigned.apk" <<'PY'
import sys, zipfile, shutil
base, dex, out = sys.argv[1], sys.argv[2], sys.argv[3]
shutil.copyfile(base, out)
with zipfile.ZipFile(out, 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(dex, 'classes.dex')
PY

echo "== zipalign =="
"$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

if [ ! -f "$KS" ]; then
  echo "== creating signing key at $KS (keep a private backup!) =="
  mkdir -p "$(dirname "$KS")"
  keytool -genkeypair -keystore "$KS" -alias "$KS_ALIAS" -keyalg RSA -keysize 2048 -validity 10950 \
    -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -dname "CN=My Finance Assistant, O=Ahmed Abdallah, L=Cairo, C=EG" >/dev/null 2>&1
fi

echo "== apksigner =="
"$BT/apksigner" sign --ks "$KS" --ks-key-alias "$KS_ALIAS" --ks-pass "pass:$KS_PASS" \
  --key-pass "pass:$KS_PASS" --v1-signing-enabled true --v2-signing-enabled true \
  --v4-signing-enabled false --out "$APK_OUT" "$OUT/aligned.apk"

"$BT/apksigner" verify --print-certs "$APK_OUT" | head -5
ls -la "$APK_OUT"
echo "APK: $APK_OUT"
