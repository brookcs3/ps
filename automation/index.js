#!/usr/bin/env node

/**
 * Main automation coordinator
 * This process runs as a sidecar to the Tauri app and handles all automation logic
 */

import { initBrowser, closeBrowser, isLoggedIn } from './browser.js';
import { login, shareCloset, shareCommunityItems } from './sharing.js';
import { loadCredentials } from './session.js';
import { CaptchaTracker } from './captcha.js';
import { shouldPauseForLimits } from './timing.js';
import { initDatabase, recordShare, recordEvent, getSharesToday, updateDailyStats, getStatsSummary } from './database.js';
import { formatDuration } from './utils.js';

// Global state
let browser = null;
let context = null;
let page = null;
let db = null;
let captchaTracker = null;
let isRunning = false;
let isPaused = false;
let currentConfig = null;

/**
 * Initialize the automation engine
 */
async function initialize(config) {
  console.log('[INIT] Initializing automation engine...');

  currentConfig = config;
  db = initDatabase();
  captchaTracker = new CaptchaTracker();

  reportProgress({
    type: 'init-start',
    message: 'Initializing automation engine',
    timestamp: new Date().toISOString()
  });

  // Initialize browser
  const browserData = await initBrowser();
  browser = browserData.browser;
  context = browserData.context;
  page = browserData.page;

  reportProgress({
    type: 'init-browser',
    message: 'Browser initialized',
    timestamp: new Date().toISOString()
  });

  // Check if already logged in
  const loggedIn = browserData.sessionRestored && await isLoggedIn(page);

  if (!loggedIn) {
    // Need to login
    const credentials = await loadCredentials();

    if (!credentials) {
      reportProgress({
        type: 'init-error',
        message: 'No credentials found - please configure username/password',
        timestamp: new Date().toISOString()
      });
      throw new Error('No credentials configured');
    }

    const loginSuccess = await login(page, context, credentials.username, credentials.password, reportProgress);

    if (!loginSuccess) {
      throw new Error('Login failed');
    }
  }

  reportProgress({
    type: 'init-complete',
    message: 'Automation engine ready',
    timestamp: new Date().toISOString()
  });

  console.log('[INIT] Ready');
}

/**
 * Main automation loop
 */
async function runAutomationLoop() {
  console.log('[AUTOMATION] Starting main loop');

  isRunning = true;

  recordEvent(db, 'automation-start', 'Automation started');

  while (isRunning) {
    try {
      if (isPaused) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        continue;
      }

      // Check if within active hours
      if (!isWithinActiveHours(currentConfig)) {
        reportProgress({
          type: 'waiting-for-schedule',
          message: 'Waiting for scheduled active hours',
          timestamp: new Date().toISOString()
        });
        await new Promise(resolve => setTimeout(resolve, 60000)); // Check every minute
        continue;
      }

      // Check daily limits
      const sharesToday = getSharesToday(db);
      const limitCheck = shouldPauseForLimits(sharesToday, currentConfig);

      if (limitCheck.shouldPause) {
        reportProgress({
          type: 'daily-limit-reached',
          message: limitCheck.reason,
          sharesToday,
          timestamp: new Date().toISOString()
        });

        // Pause until tomorrow
        await waitUntilTomorrow();
        continue;
      }

      if (limitCheck.shouldSlowDown) {
        reportProgress({
          type: 'slowing-down',
          message: limitCheck.reason,
          sharesToday,
          timestamp: new Date().toISOString()
        });

        // Increase delays by 50%
        currentConfig.shareDelaySeconds *= 1.5;
      }

      // Check CAPTCHA rate
      const captchaAction = captchaTracker.getRecommendedAction(currentConfig);

      if (captchaAction.action === 'pause') {
        reportProgress({
          type: 'captcha-limit-reached',
          message: captchaAction.message,
          timestamp: new Date().toISOString()
        });

        await waitUntilTomorrow();
        continue;
      } else if (captchaAction.action === 'slow-down') {
        reportProgress({
          type: 'captcha-slowdown',
          message: captchaAction.message,
          timestamp: new Date().toISOString()
        });

        currentConfig.shareDelaySeconds *= 2;
      }

      // Community engagement (if enabled)
      if (currentConfig.communityEngagement?.enabled) {
        const itemsToShare = Math.floor(currentConfig.communityEngagement.shareOthersPerHour / 2);

        if (itemsToShare > 0) {
          await shareCommunityItems(page, currentConfig, reportProgress, itemsToShare);
        }
      }

      // Share own closet
      const result = await shareCloset(page, currentConfig, reportProgress);

      // Record cycle completion
      const today = new Date().toISOString().split('T')[0];
      updateDailyStats(db, today, 'cycles_completed', 1);

      // Calculate next cycle time
      const cycleInterval = calculateNextCycleInterval(currentConfig);

      reportProgress({
        type: 'waiting-for-next-cycle',
        message: `Waiting ${formatDuration(cycleInterval)} until next share cycle`,
        nextCycleIn: cycleInterval,
        timestamp: new Date().toISOString()
      });

      await new Promise(resolve => setTimeout(resolve, cycleInterval));

    } catch (error) {
      console.error('[AUTOMATION] Error in main loop:', error);

      recordEvent(db, 'automation-error', error.message);

      reportProgress({
        type: 'automation-error',
        message: `Error: ${error.message}`,
        error: error.stack,
        timestamp: new Date().toISOString()
      });

      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, 60000));
    }
  }

  console.log('[AUTOMATION] Loop stopped');
}

/**
 * Check if current time is within active hours
 */
function isWithinActiveHours(config) {
  if (!config.schedule?.enabled) {
    return true; // Always active if schedule disabled
  }

  const now = new Date();
  const pt = new Date(now.toLocaleString('en-US', { timeZone: config.schedule.timezone || 'America/Los_Angeles' }));
  const currentHour = pt.getHours();

  return config.schedule.activeHours.includes(currentHour);
}

/**
 * Calculate interval until next share cycle
 */
function calculateNextCycleInterval(config) {
  // Base calculation: how often should we share to hit daily target?
  const dailyTarget = config.dailyShareTarget || 8000;
  const closetSize = 400; // Default estimate, could be dynamic

  const cyclesPerDay = Math.ceil(dailyTarget / closetSize);
  const activeHours = config.schedule?.enabled
    ? config.schedule.activeHours.length
    : 12; // Default 12 active hours

  const intervalHours = activeHours / cyclesPerDay;
  const intervalMs = intervalHours * 60 * 60 * 1000;

  // Add some randomization (±20%)
  const randomized = intervalMs * (0.8 + Math.random() * 0.4);

  return Math.max(30 * 60 * 1000, randomized); // Minimum 30 minutes
}

/**
 * Wait until tomorrow (reset at midnight PT)
 */
async function waitUntilTomorrow() {
  const now = new Date();
  const tomorrow = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const waitTime = tomorrow.getTime() - now.getTime();

  reportProgress({
    type: 'waiting-until-tomorrow',
    message: `Paused until tomorrow (${formatDuration(waitTime)})`,
    resumeAt: tomorrow.toISOString(),
    timestamp: new Date().toISOString()
  });

  await new Promise(resolve => setTimeout(resolve, waitTime));
}

/**
 * Send progress update to parent process (Tauri)
 */
function reportProgress(data) {
  // Send to stdout for parent process to read
  console.log(JSON.stringify({ type: 'progress', ...data }));

  // Also record important events in database
  if (['share-cycle-complete', 'automation-error', 'captcha-detected', 'daily-limit-reached'].includes(data.type)) {
    recordEvent(db, data.type, data.message, data);
  }
}

/**
 * Handle commands from parent process
 */
process.stdin.on('data', async (data) => {
  try {
    const command = JSON.parse(data.toString());

    console.log('[COMMAND]', command.type);

    switch (command.type) {
      case 'start':
        if (!isRunning) {
          currentConfig = command.config;
          await initialize(currentConfig);
          runAutomationLoop();
        }
        break;

      case 'pause':
        isPaused = true;
        reportProgress({ type: 'paused', message: 'Automation paused' });
        break;

      case 'resume':
        isPaused = false;
        reportProgress({ type: 'resumed', message: 'Automation resumed' });
        break;

      case 'stop':
        isRunning = false;
        isPaused = false;
        if (browser) {
          await closeBrowser(browser, context);
        }
        reportProgress({ type: 'stopped', message: 'Automation stopped' });
        process.exit(0);
        break;

      case 'get-stats':
        const stats = getStatsSummary(db);
        reportProgress({ type: 'stats-response', stats });
        break;

      case 'update-config':
        currentConfig = { ...currentConfig, ...command.config };
        reportProgress({ type: 'config-updated', message: 'Configuration updated' });
        break;

      default:
        console.error('[COMMAND] Unknown command:', command.type);
    }
  } catch (error) {
    console.error('[COMMAND] Error processing command:', error);
  }
});

/**
 * Handle process termination
 */
process.on('SIGTERM', async () => {
  console.log('[PROCESS] SIGTERM received');
  isRunning = false;

  if (browser) {
    await closeBrowser(browser, context);
  }

  if (db) {
    db.close();
  }

  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[PROCESS] SIGINT received');
  isRunning = false;

  if (browser) {
    await closeBrowser(browser, context);
  }

  if (db) {
    db.close();
  }

  process.exit(0);
});

// Keep process alive
console.log('[PROCESS] Automation engine started - waiting for commands');
