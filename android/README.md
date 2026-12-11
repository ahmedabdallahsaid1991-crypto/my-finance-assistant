# My Finance Assistant — Android app

This folder builds a small Android wrapper around the existing web app
(`https://ahmedabdallahsaid1991-crypto.github.io/my-finance-assistant/`) and adds
bank-SMS reading on the phone.

- The app opens the **same live web app** in a WebView, so it looks and works like
  the browser version, uses the same Firebase project, and picks up web updates
  automatically.
- Incoming SMS are read on the phone. A message that looks like a deduction
  (خصم / debited / purchase / withdrawal …) becomes a suggested expense: a
  notification plus a card inside the app.
- Pressing **تسجيل في التطبيق** opens the app's own "حركة مالية" form, filled in with
  the amount, merchant, card and date. The expense is saved only when the user taps
  **حفظ الحركة**.
- No bank account or card is linked, nothing is withdrawn, and the SMS text never
  leaves the phone. The only thing that syncs is the expense the user confirms,
  through the web app's own Firebase sync.

## Build

No Gradle, no Android Studio. A GitHub Actions workflow (`.github/workflows/build-apk.yml`)
builds the APK on a runner and commits it to `app/my-finance-assistant.apk`.

Locally, with a JDK 11+ and the Android build-tools + platform android.jar:

```bash
ANDROID_SDK_ROOT=/path/to/sdk \
BUILD_TOOLS=/path/to/sdk/build-tools/34.0.0 \
PLATFORM_JAR=/path/to/sdk/platforms/android-34/android.jar \
bash android/build.sh
```

The signing key is `android/myfinance.jks` (store/key password `myfinance2026`,
alias `myfinance`). Keep it: Android only accepts an update that is signed with the
same key as the installed app.

## Install on the phone

1. Download `my-finance-assistant.apk` from
   `https://ahmedabdallahsaid1991-crypto.github.io/my-finance-assistant/app/my-finance-assistant.apk`
2. Open the downloaded file. Android asks to allow installs from this source the
   first time — allow it, then press تثبيت / Install.
3. Open **My Finance Assistant** and allow SMS access when asked.
4. Sign in with the same email and password as the web app.

## Staying on the current web build

The app never trusts a cached copy of the web app:

- It opens `index.html?app=android&d=YYYYMMDD`, a URL the WebView has not cached,
  so the first launch of each day always goes to the network.
- Once a day it also clears the WebView's own file cache. Page data (localStorage)
  and the Firebase session are kept, so the login survives.
- Pull down while the page is at the top: a pill shows "أفلت للتحديث", release and
  it reloads with a unique timestamp URL. That forces the newest build without
  reinstalling the APK.
- The build actually loaded is logged as `MFA: loaded page title: ...` and the
  sign-in screen shows it ("الإصدار 7.9.32").

## Versions

| versionName | versionCode | what changed |
|---|---|---|
| 1.0 | 1 | first build: WebView wrapper, SMS receiver, suggested expense |
| 1.1 | 2 | pull-to-refresh, cache-busted load |
| 1.2 | 3 | daily cache bucket + once-a-day cache clear, build title logged |
