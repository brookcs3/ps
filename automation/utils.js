/**
 * Utility functions for randomization and timing
 */

/**
 * Generate random number between min and max (inclusive)
 */
export function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generate random number with Gaussian (normal) distribution
 * Uses Box-Muller transform
 */
export function gaussianRandom(mean, stddev) {
  const u1 = Math.random();
  const u2 = Math.random();
  const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return z0 * stddev + mean;
}

/**
 * Get a random realistic user agent string
 */
export function getRandomUserAgent() {
  const userAgents = [
    // Chrome on macOS
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    // Chrome on Windows 11
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    // Chrome on Windows 10
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    // Firefox on macOS
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0',
    // Firefox on Windows
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  ];

  return userAgents[randomBetween(0, userAgents.length - 1)];
}

/**
 * Sleep for a random duration with Gaussian distribution
 */
export async function randomSleep(meanMs, stddevMs) {
  const duration = Math.max(1000, gaussianRandom(meanMs, stddevMs));
  return new Promise(resolve => setTimeout(resolve, duration));
}

/**
 * Check if current time is within Posh Party hours (PT timezone)
 */
export function isPartyTime() {
  const now = new Date();
  const ptHour = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })).getHours();

  // Posh Parties at 9 AM, 12 PM, 4 PM, 7 PM PT
  const partyHours = [9, 12, 16, 19];
  return partyHours.includes(ptHour);
}

/**
 * Get next Posh Party time
 */
export function getNextPartyTime() {
  const now = new Date();
  const partyHours = [9, 12, 16, 19];

  const pt = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  const currentHour = pt.getHours();

  for (const hour of partyHours) {
    if (hour > currentHour) {
      const nextParty = new Date(pt);
      nextParty.setHours(hour, 0, 0, 0);
      return nextParty;
    }
  }

  // If no more parties today, return tomorrow's first party
  const tomorrow = new Date(pt);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(partyHours[0], 0, 0, 0);
  return tomorrow;
}

/**
 * Format time duration in human-readable format
 */
export function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

/**
 * Current timestamp in ISO format
 */
export function timestamp() {
  return new Date().toISOString();
}
