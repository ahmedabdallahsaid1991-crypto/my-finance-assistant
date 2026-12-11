#!/usr/bin/env bash
# Runs on a GitHub Actions ubuntu runner: builds the APK, boots an emulator,
# walks the SMS -> suggested expense flow, then commits the APK and screenshots.
set -uo pipefail

export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}"
if [ -n "${JAVA_HOME_17_X64:-}" ]; then export JAVA_HOME="$JAVA_HOME_17_X64"; fi
export PATH="$JAVA_HOME/bin:$ANDROID_SDK_ROOT/platform-tools:$ANDROID_SDK_ROOT/emulator:$PATH"

echo "java: $(java -version 2>&1 | head -1)"
echo "sdk: $ANDROID_SDK_ROOT"

BT="$ANDROID_SDK_ROOT/build-tools/34.0.0"
PLAT="$ANDROID_SDK_ROOT/platforms/android-34/android.jar"
if [ ! -x "$BT/aapt2" ] || [ ! -f "$PLAT" ]; then
  echo "downloading build-tools + platform"
  mkdir -p /tmp/sdkdl && cd /tmp/sdkdl
  [ -d android-14 ] || { curl -sSLo bt.zip https://dl.google.com/android/repository/build-tools_r34-linux.zip && unzip -q -o bt.zip; }
  [ -d android-34 ] || { curl -sSLo plat.zip https://dl.google.com/android/repository/platform-34-ext7_r03.zip && unzip -q -o plat.zip; }
  BT=/tmp/sdkdl/android-14
  PLAT=/tmp/sdkdl/android-34/android.jar
  cd - >/dev/null
fi

echo "== build =="
ANDROID_SDK_ROOT="$ANDROID_SDK_ROOT" BUILD_TOOLS="$BT" PLATFORM_JAR="$PLAT" bash android/build.sh || exit 1

echo "== emulator =="
if [ ! -e /dev/kvm ]; then echo "NO KVM on this runner"; fi
SDKM="$ANDROID_SDK_ROOT/cmdline-tools/latest/bin/sdkmanager"
[ -x "$SDKM" ] || SDKM="$(command -v sdkmanager)"
AVDM="$ANDROID_SDK_ROOT/cmdline-tools/latest/bin/avdmanager"
[ -x "$AVDM" ] || AVDM="$(command -v avdmanager)"
yes | "$SDKM" --licenses >/dev/null 2>&1
yes | "$SDKM" --install "platform-tools" "emulator" "system-images;android-30;default;x86_64" > /tmp/sdkm.log 2>&1 || tail -20 /tmp/sdkm.log
echo no | "$AVDM" create avd -n ev30 -k "system-images;android-30;default;x86_64" -d pixel_4 --force > /tmp/avd.log 2>&1 || tail -20 /tmp/avd.log

nohup "$ANDROID_SDK_ROOT/emulator/emulator" -avd ev30 -no-window -no-snapshot -noaudio -no-boot-anim \
  -gpu swiftshader_indirect -memory 2048 -accel auto -netdelay none -netspeed full > /tmp/emulator.log 2>&1 &
sleep 10
adb start-server >/dev/null 2>&1

echo "== evidence =="
bash android/ci-evidence.sh
EVIDENCE_RC=$?
echo "evidence exit: $EVIDENCE_RC"
adb emu kill >/dev/null 2>&1

echo "== commit =="
git config user.name "My Finance Assistant build"
git config user.email "build@users.noreply.github.com"
git add -A app evidence
if git diff --cached --quiet; then
  echo "nothing to commit"
else
  git commit -m "APK build + emulator evidence [skip ci]"
  git push
fi
exit 0
