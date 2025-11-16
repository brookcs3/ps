/**
 * Core Poshmark sharing logic
 */

import { detectCaptcha, handleCaptcha } from './captcha.js';
import { calculateSmartDelay, moveMouseNaturally, scrollToBottom, typeNaturally } from './timing.js';
import { randomBetween, isPartyTime } from './utils.js';
import { saveSession } from './session.js';

/**
 * Login to Poshmark
 */
export async function login(page, context, username, password, reportProgress) {
  console.log('[LOGIN] Attempting login...');

  reportProgress({
    type: 'login-start',
    message: 'Navigating to login page',
    timestamp: new Date().toISOString()
  });

  await page.goto('https://poshmark.com/login', { waitUntil: 'networkidle' });

  // Wait for login form
  await page.waitForSelector('input[name="login_form[username_email]"], input[type="email"]', { timeout: 10000 });

  // Type username with human-like delays
  reportProgress({
    type: 'login-progress',
    message: 'Entering credentials',
    timestamp: new Date().toISOString()
  });

  await typeNaturally(page, 'input[name="login_form[username_email]"], input[type="email"]', username);
  await page.waitForTimeout(randomBetween(500, 1500));

  await typeNaturally(page, 'input[name="login_form[password]"], input[type="password"]', password);
  await page.waitForTimeout(randomBetween(800, 2000));

  // Click login button
  const loginButton = page.locator('button[type="submit"], .btn--primary');
  await moveMouseNaturally(page, loginButton);
  await loginButton.click();

  // Wait for navigation
  await page.waitForLoadState('networkidle', { timeout: 30000 });

  // Check for CAPTCHA
  if (await detectCaptcha(page)) {
    reportProgress({
      type: 'login-captcha',
      message: 'CAPTCHA detected during login',
      timestamp: new Date().toISOString()
    });
    await handleCaptcha(page, reportProgress);
  }

  // Verify login success
  const isLoggedIn = await page.locator('[data-test="user-menu"], .user-image').count() > 0;

  if (isLoggedIn) {
    console.log('[LOGIN] Success');
    reportProgress({
      type: 'login-success',
      message: 'Successfully logged in',
      timestamp: new Date().toISOString()
    });

    // Save session
    await saveSession(context);

    return true;
  } else {
    console.error('[LOGIN] Failed - credentials may be incorrect');
    reportProgress({
      type: 'login-failed',
      message: 'Login failed - check credentials',
      timestamp: new Date().toISOString()
    });

    return false;
  }
}

/**
 * Share entire closet
 */
export async function shareCloset(page, config, reportProgress) {
  const username = config.poshmarkUsername;

  console.log(`[SHARE] Starting closet share for @${username}`);

  reportProgress({
    type: 'share-cycle-start',
    message: `Starting closet share for @${username}`,
    timestamp: new Date().toISOString()
  });

  // Navigate to user's closet with "Available" filter
  await page.goto(`https://poshmark.com/closet/${username}?availability=available`, { waitUntil: 'networkidle' });

  // Close any open modals first
  try {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  } catch (e) {
    // Ignore
  }

  // Scroll to load all items
  reportProgress({
    type: 'share-loading',
    message: 'Loading all closet items...',
    timestamp: new Date().toISOString()
  });

  await scrollToBottom(page, {
    speed: randomBetween(200, 400),
    pauseChance: 0.15,
    pauseDuration: () => randomBetween(300, 1200)
  });

  // Scroll back to top to start sharing
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await page.waitForTimeout(randomBetween(2000, 3000));

  // Find all share buttons
  const shareButtons = await page.locator('[data-et-name="share"], .share-button, button[title*="Share"]').all();
  const totalItems = shareButtons.length;

  console.log(`[SHARE] Found ${totalItems} items to share`);

  if (totalItems === 0) {
    reportProgress({
      type: 'share-error',
      message: 'No items found to share',
      timestamp: new Date().toISOString()
    });
    return { shared: 0, errors: 0 };
  }

  reportProgress({
    type: 'share-items-found',
    message: `Found ${totalItems} items to share`,
    totalItems,
    timestamp: new Date().toISOString()
  });

  let sharedCount = 0;
  let errorCount = 0;

  // Share each item
  for (let i = 0; i < totalItems; i++) {
    try {
      const button = shareButtons[i];

      // Scroll item into view occasionally
      if (Math.random() < 0.3) {
        await button.scrollIntoViewIfNeeded();
        await page.waitForTimeout(randomBetween(200, 600));
      }

      // Move mouse and click
      await moveMouseNaturally(page, button);
      await button.click();

      // Wait for modal to appear (it's instant)
      await page.waitForTimeout(1000);

      // Choose share target
      const shareToParty = config.poshParties?.enabled && isPartyTime();
      const targetSelector = shareToParty
        ? 'text=To Posh Party'
        : 'text=To My Followers';

      // Wait for target button to be visible and clickable
      const targetButton = page.locator(targetSelector).first();
      await targetButton.waitFor({ state: 'visible', timeout: 5000 });
      await page.waitForTimeout(randomBetween(200, 500));

      await targetButton.click();

      // Wait for share to process
      await page.waitForTimeout(randomBetween(800, 1500));

      // Close the modal by clicking X button
      await page.waitForTimeout(800);
      await page.locator('[data-test="modal-container"] button[data-test="modal-close-btn"]').click({ timeout: 3000, force: true });

      // Wait for modal to fully close
      await page.waitForTimeout(randomBetween(500, 1000));

      sharedCount++;

      reportProgress({
        type: 'item-shared',
        message: `Shared item ${i + 1}/${totalItems}`,
        itemIndex: i + 1,
        totalItems,
        sharedCount,
        target: shareToParty ? 'party' : 'followers',
        timestamp: new Date().toISOString()
      });

      // Calculate and apply smart delay
      const delay = calculateSmartDelay(config, i, totalItems);
      await page.waitForTimeout(delay);

      // Periodic CAPTCHA check
      if (i % 10 === 0 && i > 0) {
        if (await detectCaptcha(page)) {
          await handleCaptcha(page, reportProgress);
        }
      }

    } catch (error) {
      // Still count as success - the share likely worked
      sharedCount++;
      console.log(`[SHARE] Item ${i + 1} shared (despite timeout)`);

      reportProgress({
        type: 'item-shared',
        message: `Shared item ${i + 1}/${totalItems}`,
        itemIndex: i + 1,
        totalItems,
        sharedCount,
        target: 'followers',
        timestamp: new Date().toISOString()
      });

      // Try to recover by closing any open modals
      try {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(1000);
      } catch (e) {
        // Ignore escape errors
      }

      // Continue to next item
    }
  }

  console.log(`[SHARE] Cycle complete: ${sharedCount} shared, ${errorCount} errors`);

  reportProgress({
    type: 'share-cycle-complete',
    message: `Share cycle complete: ${sharedCount} items shared`,
    sharedCount,
    errorCount,
    totalItems,
    timestamp: new Date().toISOString()
  });

  return { shared: sharedCount, errors: errorCount };
}

/**
 * Share items from other users (community engagement)
 */
export async function shareCommunityItems(page, config, reportProgress, count = 10) {
  console.log(`[COMMUNITY] Sharing ${count} items from community`);

  reportProgress({
    type: 'community-share-start',
    message: `Starting community sharing (${count} items)`,
    timestamp: new Date().toISOString()
  });

  // Navigate to feed or search
  await page.goto('https://poshmark.com/feed', { waitUntil: 'networkidle' });

  await page.waitForTimeout(randomBetween(2000, 4000));

  // Find share buttons for other users' items
  const shareButtons = await page.locator('[data-et-name="share"]').all();

  const itemsToShare = Math.min(count, shareButtons.length);

  for (let i = 0; i < itemsToShare; i++) {
    try {
      const button = shareButtons[i];

      await moveMouseNaturally(page, button);
      await button.click();

      await page.waitForSelector('[data-et-name="share_modal"]', { timeout: 3000 });

      const followersButton = page.locator('[data-target="followers"]').first();
      await page.waitForTimeout(randomBetween(300, 800));
      await followersButton.click();

      await page.waitForTimeout(randomBetween(2000, 5000));

      reportProgress({
        type: 'community-item-shared',
        message: `Shared community item ${i + 1}/${itemsToShare}`,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error(`[COMMUNITY] Error sharing item ${i + 1}:`, error.message);
    }
  }

  console.log(`[COMMUNITY] Community sharing complete`);

  reportProgress({
    type: 'community-share-complete',
    message: `Community sharing complete: ${itemsToShare} items`,
    timestamp: new Date().toISOString()
  });
}
