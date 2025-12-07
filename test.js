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

    // --- Handle permission dialog(s) (e.g. "Allow notifications") ---
    // Try a set of common Android permission button selectors and click the first available.
    async function tryClickSelectors(selectors, retries = 6, interval = 500) {
      for (let r = 0; r < retries; r++) {
        for (const sel of selectors) {
          try {
            const el = await client.$(sel);
            if (await el.isExisting()) {
              try {
                await el.click();
                console.log('Clicked selector:', sel);
                return true;
              } catch (clickErr) {
                // continue trying other selectors
              }
            }
          } catch (e) {
            // ignore and try next selector
          }
        }
        await client.pause(interval);
      }
      return false;
    }

    const permissionSelectors = [
      '//*[@resource-id="com.android.permissioncontroller:id/permission_allow_button"]',
      '//*[@resource-id="com.android.packageinstaller:id/permission_allow_button"]',
      '//*[@text="Allow"]',
      '//*[contains(@text,"Allow")]',
      '//*[@content-desc="Allow"]'
    ];

    // Try to accept any permission prompt that appears shortly after install/open.
    const permissionClicked = await tryClickSelectors(permissionSelectors, 8, 500);
    if (permissionClicked) {
      console.log('Accepted permission dialog.');
    } else {
      console.log('No permission dialog detected (or auto-allowed).');
    }

    // --- Onboarding flow: there are 3 instruction steps. Click Next -> Next -> Get Started ---
    const nextSelectors = [
      '~Next',
      '//*[@text="Next"]',
      '//*[contains(@text,"Next")]',
      '//*[@content-desc="Next"]',
      '//*[@resource-id="com.reih.bw_flutter_app:id/next_button"]'
    ];

    const getStartedSelectors = [
      '//*[@text="Get Started"]',
      '//*[contains(@text,"Get Started")]',
      '~Get Started',
      '//*[@content-desc="get_started"]',
      '//*[@resource-id="com.reih.bw_flutter_app:id/get_started_button"]'
    ];

    // Click Next twice (step 1 -> 2, step 2 -> 3). If Next isn't present, we'll continue silently.
    for (let i = 0; i < 2; i++) {
      const clicked = await tryClickSelectors(nextSelectors, 8, 500);
      console.log(`Attempted Next press ${i + 1}:`, clicked ? 'clicked' : 'not found');
      await client.pause(600);
    }

    // // On Step 3 there may be a Login button; detect and log its presence.
    // const loginSelectors = ['//*[@text="Login"]', '~Login', '//*[contains(@text,"Login")]', '//*[@resource-id="com.reih.bw_flutter_app:id/login_button"]'];
    // const loginFound = await tryClickSelectors(loginSelectors, 1, 200);
    // if (loginFound) {
    //   console.log('Login button exists on step 3 (clicked)');
    //   // If clicking navigates away undesirably, you may want to remove the auto-click above and only assert existence.
    // } else {
    //   console.log('Login button not found on step 3 (or not clickable).');
    // }

    // Click Get Started to proceed to the sign-up screen
    const gotStarted = await tryClickSelectors(getStartedSelectors, 8, 500);
    if (!gotStarted) {
      console.warn('Get Started button not found. The onboarding flow selectors may need updating.');
    } else {
      console.log('Clicked Get Started.');
    }

    // --- Verify Email field exists on the sign-up screen ---
    const emailSelectors = [
      '//*[@resource-id="com.reih.bw_flutter_app:id/email"]',
      '//*[@text="Email"]',
      '//*[contains(@text,"Email")]',
      '//*[@content-desc="email"]',
      '//android.widget.EditText'
    ];

    let emailExists = false;
    for (let r = 0; r < 10; r++) {
      for (const sel of emailSelectors) {
        try {
          const el = await client.$(sel);
          if (await el.isExisting()) {
            console.log('Found email input with selector:', sel);
            emailExists = true;
            break;
          }
        } catch (e) {
          // ignore
        }
      }
      if (emailExists) break;
      await client.pause(500);
    }

    if (!emailExists) {
      throw new Error('Email input not found after onboarding flow. Update selectors if the app UI changed.');
    }

    console.log('Email field is present. Onboarding flow succeeded.');

    // Take a final screenshot for debugging
    const screenshot = await client.takeScreenshot();
    console.log('Screenshot taken (base64 length):', screenshot.length);
  } catch (err) {
    console.error('Test failed with error:', err);
    process.exitCode = 2;
  } finally {
    await client.deleteSession();
  }
}

main();