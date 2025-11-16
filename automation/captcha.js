/**
 * CAPTCHA detection and handling
 */

import { randomBetween } from './utils.js';

/**
 * Detect if CAPTCHA is present on page
 */
export async function detectCaptcha(page) {
  const captchaSelectors = [
    'iframe[src*="recaptcha"]',
    'iframe[src*="captcha"]',
    '.g-recaptcha',
    '#captcha-container',
    'iframe[title*="reCAPTCHA"]',
    '[data-captcha]',
    '.captcha-container'
  ];

  for (const selector of captchaSelectors) {
    try {
      const isVisible = await page.locator(selector).isVisible({ timeout: 1000 });
      if (isVisible) {
        return true;
      }
    } catch (error) {
      // Selector not found or not visible, continue checking
      continue;
    }
  }

  // Check for text indicators
  const bodyText = await page.textContent('body').catch(() => '');
  const captchaKeywords = ['captcha', 'verify you\'re human', 'security check', 'prove you\'re not a robot'];

  for (const keyword of captchaKeywords) {
    if (bodyText.toLowerCase().includes(keyword)) {
      return true;
    }
  }

  return false;
}

/**
 * Handle CAPTCHA encounter
 */
export async function handleCaptcha(page, reportProgress) {
  console.log('[CAPTCHA] Detected - pausing automation');

  reportProgress({
    type: 'captcha-detected',
    message: 'CAPTCHA detected - user intervention required',
    timestamp: new Date().toISOString()
  });

  // Bring browser to front
  try {
    await page.bringToFront();
  } catch (error) {
    console.warn('[CAPTCHA] Could not bring page to front:', error.message);
  }

  // Wait for CAPTCHA to be solved (check every 5 seconds)
  let attempts = 0;
  const maxAttempts = 180; // 15 minutes maximum wait

  while (await detectCaptcha(page)) {
    await page.waitForTimeout(5000);
    attempts++;

    if (attempts >= maxAttempts) {
      reportProgress({
        type: 'captcha-timeout',
        message: 'CAPTCHA not solved after 15 minutes - automation paused',
        timestamp: new Date().toISOString()
      });
      throw new Error('CAPTCHA timeout - not solved within 15 minutes');
    }

    // Periodic reminder
    if (attempts % 12 === 0) {
      reportProgress({
        type: 'captcha-waiting',
        message: `Still waiting for CAPTCHA solve (${Math.floor(attempts / 12)} minutes)`,
        timestamp: new Date().toISOString()
      });
    }
  }

  console.log('[CAPTCHA] Solved - resuming automation');

  reportProgress({
    type: 'captcha-solved',
    message: 'CAPTCHA solved - resuming automation',
    timestamp: new Date().toISOString()
  });

  // Extra pause after CAPTCHA solve (mimic human recovering)
  await page.waitForTimeout(randomBetween(3000, 8000));
}

/**
 * Track CAPTCHA encounters for rate monitoring
 */
export class CaptchaTracker {
  constructor() {
    this.encounters = [];
  }

  recordEncounter() {
    this.encounters.push(new Date());
  }

  getCountToday() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return this.encounters.filter(date => date >= today).length;
  }

  shouldReduceSpeed(config) {
    const maxCaptchaPerDay = config.safety?.maxCaptchaPerDay || 5;
    return this.getCountToday() >= 3 && this.getCountToday() < maxCaptchaPerDay;
  }

  shouldPause(config) {
    const maxCaptchaPerDay = config.safety?.maxCaptchaPerDay || 5;
    return this.getCountToday() >= maxCaptchaPerDay;
  }

  getRecommendedAction(config) {
    const count = this.getCountToday();

    if (count >= (config.safety?.maxCaptchaPerDay || 5)) {
      return { action: 'pause', message: 'Too many CAPTCHAs - pause until tomorrow' };
    } else if (count >= 3) {
      return { action: 'slow-down', message: 'Multiple CAPTCHAs - reducing speed by 100%' };
    } else if (count >= 1) {
      return { action: 'monitor', message: 'CAPTCHA detected - monitoring closely' };
    } else {
      return { action: 'normal', message: 'No CAPTCHAs today' };
    }
  }

  reset() {
    this.encounters = [];
  }
}
