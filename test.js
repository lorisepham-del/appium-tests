const wdio = require("webdriverio");

// Read configuration from environment with sensible defaults.
// You can set these in PowerShell like:
// $env:APK_PATH = 'C:\path\to\app.apk'; $env:DEVICE_NAME = 'emulator-5554'; node test.js
const APPIUM_HOST = process.env.APPIUM_HOST || '127.0.0.1';
const APPIUM_PORT = parseInt(process.env.APPIUM_PORT || '4723', 10);
const DEVICE_NAME = process.env.DEVICE_NAME || 'emulator-5554';
const PLATFORM_VERSION = process.env.PLATFORM_VERSION || undefined; // optional
const APK_PATH = process.env.APK_PATH || "C:\\Users\\Admin\\Downloads\\adb\\app-release.apk"; // optional — if provided Appium will install it
const APP_PACKAGE = process.env.APP_PACKAGE || 'com.reih.bw_flutter_app';
const APP_ACTIVITY = process.env.APP_ACTIVITY || "com.reih.bw_flutter_app/.MainActivity";

const opts = {
  path: '/',
  hostname: APPIUM_HOST,
  port: APPIUM_PORT,
  logLevel: 'info',
  capabilities: {
    platformName: 'Android',
    "appium:automationName": 'UiAutomator2',
    "appium:deviceName": DEVICE_NAME,
    "appium:appPackage": APP_PACKAGE,
    "appium:appActivity": APP_ACTIVITY,
    "appium:app": APK_PATH, // optional: Appium will install this APK if provided
    "appium:newCommandTimeout": 240
  }
};

async function main() {
  console.log('Starting Appium session with', { APPIUM_HOST, APPIUM_PORT, DEVICE_NAME, APK_PATH });
  const client = await wdio.remote(opts);

  try {
    // Basic sanity check: confirm current package matches expected package
    const currentPackage = await client.getCurrentPackage();
    console.log('Current package on device/emulator:', currentPackage);

    if (!currentPackage.includes('com.reih.bw_flutter_app')) {
      console.warn('Warning: current package does not match expected. Adjust APP_PACKAGE/APP_ACTIVITY if needed.');
    }

    // Example: try to find a common Flutter accessibility id or resource-id.
    // Replace the selectors below with real ids from your app.
    const selectors = [
      '~login', // accessibility id
      '//*[@resource-id="com.reih.bw_flutter_app:id/login_button"]',
      '//*[@content-desc="login"]'
    ];

    let found = null;
    for (const sel of selectors) {
      try {
        const el = await client.$(sel);
        const exists = await el.isExisting();
        if (exists) {
          found = el;
          console.log('Found element with selector:', sel);
          break;
        }
      } catch (err) {
        // ignore selector errors and try next
      }
    }

    if (found) {
      await found.click();
      console.log('Clicked the element.');
    } else {
      console.log('No sample element found. This is a placeholder test — update selectors to match your app.');
    }

    // Example: take a screenshot
    const screenshot = await client.takeScreenshot();
    console.log('Screenshot taken (base64 length):', screenshot.length);

    console.log('Test finished successfully.');
  } catch (err) {
    console.error('Test failed with error:', err);
    process.exitCode = 2;
  } finally {
    await client.deleteSession();
  }
}

main();