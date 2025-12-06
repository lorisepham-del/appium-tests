# Appium e2e tests for com.reih.bw_flutter_app

This repository contains a minimal Appium/WebdriverIO e2e test runner for the Android app `com.reih.bw_flutter_app`.

## What was added

- `test.js` — a standalone Node script that connects to an Appium server and runs a small smoke test.
- `package.json` — new `test:e2e` npm script and dev dependencies (Appium + Mocha as helper dev deps).

## Prerequisites

- Node.js 16+ installed
- Java & Android SDK installed + `adb` on PATH
- An Android device or emulator available
- Appium server (v2+) — you can install it locally with npm or run it globally

## Install

In PowerShell:

```powershell
npm install
```

To install Appium globally you can run (optional):

```powershell
npm install -g appium
# or use the locally installed appium via npx: npx appium
```

## Run Appium

Start Appium in a separate terminal:

```powershell
npx appium
```

## Running the test

You can either have the app already installed on the device/emulator or provide an APK path so Appium will install it.

Examples (PowerShell):

1) Run against an already-installed app on device/emulator:

```powershell
$env:DEVICE_NAME = "emulator-5554"
$env:APP_PACKAGE = "com.reih.bw_flutter_app"
$env:APP_ACTIVITY = "io.flutter.embedding.android.FlutterActivity"
node test.js
```

2) Have Appium install the APK before running (set `APK_PATH`):

```powershell
$env:APK_PATH = "C:\path\to\your\app.apk"
$env:DEVICE_NAME = "emulator-5554"
node test.js
```

Or use the npm script:

```powershell
$env:APK_PATH = "C:\path\to\your\app.apk"
npm run test:e2e
```

## Notes

- `test.js` contains placeholder selectors for demonstration (`~login`, `resource-id=...`). Update them to match your app's accessibility ids or resource IDs.
- If the default `APP_ACTIVITY` does not match your app, set `APP_ACTIVITY` env var to the correct activity.
- The script logs current package and saves a screenshot (base64 in console). You can modify it to write the screenshot to disk.

## Troubleshooting

- If Appium cannot start session, inspect the Appium server logs for capability or adb errors.
- Ensure the emulator/device is online (`adb devices`).

If you'd like, I can:
- Add a small test that asserts a real element in your app (if you provide an accessibility id or resource-id),
- Wire in a proper test runner (Mocha) with multiple test cases, or
- Add a `.env` loader for convenience.
