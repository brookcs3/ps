/**
 * Session and credential management
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SESSION_FILE = path.join(__dirname, 'session.json');
const CREDENTIALS_FILE = path.join(__dirname, 'credentials.json');

/**
 * Save browser session (cookies, storage state)
 */
export async function saveSession(context) {
  try {
    const state = await context.storageState();

    await fs.writeFile(
      SESSION_FILE,
      JSON.stringify({
        ...state,
        timestamp: Date.now()
      }, null, 2)
    );

    console.log('[SESSION] Saved session state');
  } catch (error) {
    console.error('[SESSION] Failed to save session:', error.message);
  }
}

/**
 * Restore browser session from saved state
 */
export async function restoreSession(context) {
  try {
    const sessionData = await fs.readFile(SESSION_FILE, 'utf-8');
    const session = JSON.parse(sessionData);

    // Check if session is less than 7 days old
    const MAX_SESSION_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days
    if (Date.now() - session.timestamp > MAX_SESSION_AGE) {
      console.log('[SESSION] Session expired (>7 days old)');
      return false;
    }

    // Restore cookies and local storage
    await context.addCookies(session.cookies);

    console.log('[SESSION] Restored session state');
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('[SESSION] No saved session found');
    } else {
      console.error('[SESSION] Failed to restore session:', error.message);
    }
    return false;
  }
}

/**
 * Save credentials (WARNING: Store securely in production!)
 */
export async function saveCredentials(username, password) {
  try {
    // NOTE: In production, use proper encryption (OS keychain, etc.)
    // This is a simple implementation for educational purposes
    await fs.writeFile(
      CREDENTIALS_FILE,
      JSON.stringify({ username, password }, null, 2)
    );

    console.log('[CREDENTIALS] Saved credentials');
  } catch (error) {
    console.error('[CREDENTIALS] Failed to save:', error.message);
  }
}

/**
 * Load saved credentials
 */
export async function loadCredentials() {
  try {
    const data = await fs.readFile(CREDENTIALS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('[CREDENTIALS] No saved credentials found');
    } else {
      console.error('[CREDENTIALS] Failed to load:', error.message);
    }
    return null;
  }
}

/**
 * Clear saved session
 */
export async function clearSession() {
  try {
    await fs.unlink(SESSION_FILE);
    console.log('[SESSION] Cleared session');
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('[SESSION] Failed to clear:', error.message);
    }
  }
}
