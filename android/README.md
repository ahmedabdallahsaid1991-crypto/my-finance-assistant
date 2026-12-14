# My Finance Assistant — Android app

A small Android shell around the existing web app
(`https://ahmedabdallahsaid1991-crypto.github.io/my-finance-assistant/`).

It opens the **same live web app** in a WebView, so it looks and works like the
browser version, uses the same Firebase project and data, and picks up web updates.

## Permissions

The app declares exactly one permission: `INTERNET`, so it can open the web app.
It asks for nothing at install or at runtime. No SMS, no notification access, no
contacts, no storage, no location, no bank account, no card.

You can check the built APK yourself:

```bash
aapt2 dump badging app/my-finance-assistant.apk | grep uses-permission
# uses-permission: name='android.permission.INTERNET'
```

## Staying on the current web build

- It opens `index.html?app=android&d=YYYYMMDD`, a URL the WebView has not cached,
  so the first launch of each day always goes to the network.
- Once a day it also clears the WebView's own file cache. Page data (localStorage)
  and the Firebase session are kept, so the login survives.
- Pull down while the page is at the top: a pill shows "أفلت للتحديث", release and
  it reloads with a unique timestamp URL. That forces the newest build without
  reinstalling the APK.
- The build actually loaded is logged as `MFA: loaded page title: ...`, and the
  sign-in screen shows it ("الإصدار 7.9.32").

## Build

No Gradle, no Android Studio. With a JDK 11+ and the Android build-tools plus
platform `android.jar`:

```bash
ANDROID_SDK_ROOT=/path/to/sdk \
BUILD_TOOLS=/path/to/sdk/build-tools/34.0.0 \
PLATFORM_JAR=/path/to/sdk/platforms/android-34/android.jar \
bash android/build.sh
```

The output is `app/my-finance-assistant.apk`.

The signing key is NOT stored in this repository. Create it once, outside the repo, and keep a private backup
(Android only accepts an update signed with the same key as the installed app):

```bash
export KS_PASS='choose-a-long-random-password'   # never commit this
export KS="$HOME/.mfa-keys/myfinance.jks"       # outside the repo
bash android/build.sh                            # creates the key on first run
```

## Install on the phone

1. Download `my-finance-assistant.apk` from
   `https://ahmedabdallahsaid1991-crypto.github.io/my-finance-assistant/app/my-finance-assistant.apk`
2. Open the downloaded file. Android asks to allow installs from this source the
   first time — allow it, then press تثبيت / Install.
3. Open **My Finance Assistant** and sign in with the same email and password as
   the web app.

## Versions

| versionName | versionCode | what changed |
|---|---|---|
| 1.0 | 1 | first build: WebView shell |
| 1.1 | 2 | pull-to-refresh, cache-busted load |
| 1.2 | 3 | daily cache bucket, once-a-day cache clear, build title logged |
| 1.3 | 4 | SMS reading removed at Ahmed's request: no SMS receiver, no SMS or notification permission, nothing but INTERNET |
| 1.4 | 5 | security: new signing key kept outside the repo, backups disabled, WebView only trusts this app's own pages, export file names sanitised |
