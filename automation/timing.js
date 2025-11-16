/**
 * Smart timing and delay calculation with human-like patterns
 */

import { gaussianRandom, randomBetween } from './utils.js';

/**
 * Calculate intelligent delay based on context
 */
export function calculateSmartDelay(config, currentIndex, totalItems) {
  const baseDelay = config.shareDelaySeconds * 1000;

  // Apply Gaussian randomization (±30% by default)
  const randomizationPercent = config.randomizationPercent || 30;
  const stddev = baseDelay * (randomizationPercent / 100);
  let delay = gaussianRandom(baseDelay, stddev);

  // Position in cycle (0 to 1)
  const position = currentIndex / totalItems;

  // Slow down at beginning and end (appears more human)
  if (position < 0.1 || position > 0.9) {
    delay *= 1.5; // 50% slower
  }

  // Occasional long pauses (simulate distraction)
  if (config.behavior?.occasionalPauses && Math.random() < (config.behavior.pauseProbability || 0.05)) {
    const [minPause, maxPause] = config.behavior.longPauseDuration || [5000, 15000];
    delay += randomBetween(minPause, maxPause);
  }

  // Clamp to reasonable range (2-30 seconds)
  return Math.max(2000, Math.min(30000, delay));
}

/**
 * Simulate natural mouse movement to a target element
 */
export async function moveMouseNaturally(page, targetElement) {
  const box = await targetElement.boundingBox();
  if (!box) return;

  // Random point within element
  const targetX = box.x + box.width / 2 + randomBetween(-10, 10);
  const targetY = box.y + box.height / 2 + randomBetween(-10, 10);

  // Current position (start from random nearby position if first move)
  const currentPosition = await page.evaluate(() => ({ x: window.mouseX || 0, y: window.mouseY || 0 }));

  // Move in steps (creates natural curve)
  const steps = randomBetween(8, 15);
  await page.mouse.move(targetX, targetY, { steps });

  // Store position for next move
  await page.evaluate(({ x, y }) => {
    window.mouseX = x;
    window.mouseY = y;
  }, { x: targetX, y: targetY });

  // Slight pause before clicking (human reaction time)
  await page.waitForTimeout(randomBetween(100, 300));
}

/**
 * Scroll page naturally with occasional pauses
 */
export async function scrollNaturally(page, options = {}) {
  const {
    distance = 1000,
    speed = randomBetween(200, 400), // pixels per second
    pauseProbability = 0.2,
    pauseDuration = () => randomBetween(200, 800)
  } = options;

  const scrollIncrement = 50; // pixels per step
  const steps = Math.floor(distance / scrollIncrement);
  const delayPerStep = (scrollIncrement / speed) * 1000;

  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, scrollIncrement);
    await page.waitForTimeout(delayPerStep);

    // Occasional pause mid-scroll
    if (Math.random() < pauseProbability) {
      await page.waitForTimeout(pauseDuration());
    }
  }
}

/**
 * Scroll to bottom of page to load all items
 */
export async function scrollToBottom(page, options = {}) {
  // Get current scroll position before scrolling
  const beforeScroll = await page.evaluate(() => ({
    scrollY: window.scrollY,
    scrollHeight: document.body.scrollHeight,
    innerHeight: window.innerHeight
  }));

  // Scroll down by viewport height (more natural than entire page)
  await scrollNaturally(page, {
    distance: beforeScroll.innerHeight,
    ...options
  });

  // Wait for any lazy-loaded content
  await page.waitForTimeout(randomBetween(1000, 2000));

  // Get position after scrolling
  const afterScroll = await page.evaluate(() => ({
    scrollY: window.scrollY,
    scrollHeight: document.body.scrollHeight,
    innerHeight: window.innerHeight
  }));

  // Check if we're at the bottom (scroll position + viewport >= total height)
  const isAtBottom = afterScroll.scrollY + afterScroll.innerHeight >= afterScroll.scrollHeight - 10; // 10px tolerance

  // Check if scroll position actually changed
  const scrollPositionChanged = Math.abs(afterScroll.scrollY - beforeScroll.scrollY) > 5; // 5px tolerance

  // Only continue scrolling if we're not at bottom AND we actually scrolled
  if (!isAtBottom && scrollPositionChanged) {
    await scrollToBottom(page, options);
  }
}

/**
 * Type text with human-like keystroke delays
 */
export async function typeNaturally(page, selector, text) {
  await page.locator(selector).fill(text, {
    delay: randomBetween(50, 150) // ms between keystrokes
  });
}

/**
 * Check if we should pause automation (approaching limits)
 */
export function shouldPauseForLimits(sharestoday, config) {
  const pauseThreshold = config.safety?.pauseAtShareCount || 8500;
  const slowDownThreshold = config.safety?.slowDownAtShareCount || 7500;

  if (sharestoday >= pauseThreshold) {
    return { shouldPause: true, reason: 'Daily limit reached' };
  }

  if (sharestoday >= slowDownThreshold) {
    return { shouldPause: false, shouldSlowDown: true, reason: 'Approaching daily limit' };
  }

  return { shouldPause: false, shouldSlowDown: false };
}

/**
 * Calculate when to resume automation after pause
 */
export function calculateResumeTime(config) {
  const recoveryHours = config.safety?.shareJailRecoveryHours || 24;
  const resumeTime = new Date();
  resumeTime.setHours(resumeTime.getHours() + recoveryHours);
  return resumeTime;
}
