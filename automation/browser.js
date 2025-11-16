/**
 * Browser initialization and management with stealth mode
 */

import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { getRandomUserAgent, randomBetween } from './utils.js';
import { restoreSession, saveSession } from './session.js';

// Apply stealth plugin
chromium.use(StealthPlugin());

/**
 * Initialize browser with stealth configuration
 */
export async function initBrowser() {
  console.log('[BROWSER] Launching browser with stealth mode...');

  const browser = await chromium.launch({
    headless: false, // CRITICAL: headed mode for detection avoidance
    channel: 'chrome', // Use installed Chrome (more realistic)
    slowMo: randomBetween(10, 30), // Slight delay between actions
    args: [
      '--disable-blink-features=AutomationControlled',
      '--disable-dev-shm-usage',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-web-security',
      '--disable-features=IsolateOrigins,site-per-process'
    ]
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent: getRandomUserAgent(),
    locale: 'en-US',
    timezoneId: 'America/Los_Angeles', // Poshmark HQ timezone
    permissions: ['notifications'],
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
    // Add realistic headers
    extraHTTPHeaders: {
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Upgrade-Insecure-Requests': '1'
    }
  });

  // Inject anti-detection scripts
  await context.addInitScript(() => {
    // Overwrite the `languages` property to use a custom getter
    Object.defineProperty(navigator, 'languages', {
      get: () => ['en-US', 'en']
    });

    // Overwrite the `plugins` property to use a custom getter
    Object.defineProperty(navigator, 'plugins', {
      get: () => [1, 2, 3, 4, 5]
    });

    // Mock WebGL vendor/renderer
    const getParameter = WebGLRenderingContext.prototype.getParameter;
    WebGLRenderingContext.prototype.getParameter = function (parameter) {
      if (parameter === 37445) {
        return 'Intel Inc.';
      }
      if (parameter === 37446) {
        return 'Intel Iris OpenGL Engine';
      }
      return getParameter.call(this, parameter);
    };

    // Store mouse position for natural movement tracking
    window.mouseX = 0;
    window.mouseY = 0;
  });

  const page = await context.newPage();

  // Try to restore previous session
  const sessionRestored = await restoreSession(context);

  return { browser, context, page, sessionRestored };
}

/**
 * Close browser gracefully
 */
export async function closeBrowser(browser, context) {
  try {
    // Save session before closing
    await saveSession(context);

    await browser.close();
    console.log('[BROWSER] Closed browser');
  } catch (error) {
    console.error('[BROWSER] Error closing:', error.message);
  }
}

/**
 * Check if user is logged in to Poshmark
 */
export async function isLoggedIn(page) {
  try {
    await page.goto('https://poshmark.com', { waitUntil: 'networkidle' });

    // Check for logged-in indicators
    const loggedInSelectors = [
      '[data-test="user-menu"]',
      '.user-image',
      'a[href*="/closet/"]',
      '.header__user-menu'
    ];

    for (const selector of loggedInSelectors) {
      const exists = await page.locator(selector).count() > 0;
      if (exists) {
        console.log('[BROWSER] User is logged in');
        return true;
      }
    }

    console.log('[BROWSER] User is not logged in');
    return false;
  } catch (error) {
    console.error('[BROWSER] Failed to check login status:', error.message);
    return false;
  }
}
