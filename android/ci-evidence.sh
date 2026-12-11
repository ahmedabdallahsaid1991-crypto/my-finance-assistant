#!/usr/bin/env bash
# Runs on the emulator runner: installs the APK, walks the SMS -> suggested expense flow,
# and leaves screenshots in evidence/.
set -uo pipefail

PKG=com.ahmedabdallah.myfinance
APK=app/my-finance-assistant.apk
OUT=evidence
FB_KEY=AIzaSyDcg94xo5l-u27lgRT_FYHp9k8ae4HplSk
FB_PROJECT=my-finance-assistant-ee45d
STEP=0
TEST_EMAIL="apk-demo-$(date +%s)@example.com"
TEST_PASS="DemoPass2026!"

mkdir -p "$OUT"

shot() {
  STEP=$((STEP + 1))
  local name
  name=$(printf "%02d-%s" "$STEP" "$1")
  adb shell screencap -p /sdcard/shot.png >/dev/null 2>&1
  adb pull /sdcard/shot.png "$OUT/$name.png" >/dev/null 2>&1
  echo "screenshot $name"
}

dump_ui() {
  adb shell uiautomator dump "/sdcard/ui-$1.xml" >/dev/null 2>&1
  adb pull "/sdcard/ui-$1.xml" "$OUT/ui-$1.xml" >/dev/null 2>&1
}

tap() { python3 android/ci_tap.py "$1" "${2:-12}" || echo "WARN: could not tap $1"; }

echo "== device =="
adb wait-for-device
for _ in $(seq 1 60); do
  [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break
  sleep 2
done
adb shell wm size 1080x1920 >/dev/null 2>&1
adb shell wm density 440 >/dev/null 2>&1
adb shell settings put system screen_off_timeout 1800000 >/dev/null 2>&1

echo "== install =="
adb install -r "$APK" || adb install "$APK"
adb shell pm list packages | grep -q "$PKG" && echo "installed: $PKG"

echo "== launch =="
adb shell am start -n "$PKG/.MainActivity" >/dev/null
sleep 6
shot "app-opened-permission-explainer"
dump_ui "1-explainer"

echo "== sms permission =="
tap "متابعة" 15
sleep 3
shot "sms-permission-prompt"
dump_ui "2-permission-prompt"
tap "Allow" 12
sleep 3
shot "after-permission"
dump_ui "3-after-permission"

echo "== wait for web app =="
for _ in $(seq 1 30); do
  adb shell uiautomator dump /sdcard/w.xml >/dev/null 2>&1
  if adb pull /sdcard/w.xml /tmp/w.xml >/dev/null 2>&1 && grep -q "famEmailInput\|name@example.com" /tmp/w.xml; then break; fi
  sleep 3
done
shot "web-app-login-screen"

echo "== create throwaway firebase account and sign in =="
SIGNUP=$(curl -s -X POST "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=$FB_KEY" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASS\",\"returnSecureToken\":true}")
ID_TOKEN=$(echo "$SIGNUP" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("idToken",""))' 2>/dev/null)
TEST_UID=$(echo "$SIGNUP" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("localId",""))' 2>/dev/null)
echo "test account: $TEST_EMAIL uid=${TEST_UID:-none}"

tap "name@example.com" 10
adb shell input text "$TEST_EMAIL"
tap "6 أحرف على الأقل" 10
adb shell input text "$TEST_PASS"
adb shell input keyevent 111 >/dev/null 2>&1
tap "دخول" 10
sleep 10
shot "signed-in-dashboard"
dump_ui "4-dashboard"

echo "== real bank-style SMS arrives =="
adb emu sms send "+201000000123" "CIB: Purchase of EGP 350.00 at CARREFOUR MAADI on card ending 4412 on 11/12/2026. Available balance EGP 8,214.55"
sleep 8
shot "bank-sms-turned-into-suggestion"
dump_ui "5-suggestion"

echo "== confirm into the app =="
tap "تسجيل في التطبيق" 10
sleep 4
shot "expense-form-prefilled"
dump_ui "6-prefilled"
tap "حفظ الحركة" 10
sleep 4
shot "expense-saved"
dump_ui "7-saved"

echo "== show it in the movements list =="
tap "الحركات" 8
sleep 3
shot "transaction-in-list"
dump_ui "8-list"

echo "== diagnostics =="
adb logcat -d -v time | grep -iE "myfinance|AndroidRuntime|chromium" | tail -300 > "$OUT/logcat.txt" 2>/dev/null || true
adb shell dumpsys package "$PKG" > "$OUT/package-dump.txt" 2>/dev/null || true

echo "== clean up the throwaway account =="
if [ -n "${ID_TOKEN:-}" ]; then
  curl -s -X POST "https://identitytoolkit.googleapis.com/v1/accounts:delete?key=$FB_KEY" \
    -H 'Content-Type: application/json' -d "{\"idToken\":\"$ID_TOKEN\"}" > "$OUT/cleanup-auth.json"
  curl -s -X DELETE "https://firestore.googleapis.com/v1/projects/$FB_PROJECT/databases/(default)/documents/users/$TEST_UID" \
    -H "Authorization: Bearer $ID_TOKEN" > "$OUT/cleanup-firestore.json"
  echo "cleanup done"
fi

echo "== done =="
ls -la "$OUT"
