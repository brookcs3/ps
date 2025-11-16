/**
 * Statistics tracking and database management
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILE = path.join(__dirname, 'stats.db');

/**
 * Initialize database and create tables
 */
export function initDatabase() {
  const db = new Database(DB_FILE);

  // Create shares table
  db.exec(`
    CREATE TABLE IF NOT EXISTS shares (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp INTEGER NOT NULL,
      item_index INTEGER,
      target TEXT,
      success INTEGER DEFAULT 1,
      error_message TEXT
    )
  `);

  // Create daily_stats table
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_stats (
      date TEXT PRIMARY KEY,
      total_shares INTEGER DEFAULT 0,
      successful_shares INTEGER DEFAULT 0,
      failed_shares INTEGER DEFAULT 0,
      captcha_encounters INTEGER DEFAULT 0,
      cycles_completed INTEGER DEFAULT 0
    )
  `);

  // Create events table
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp INTEGER NOT NULL,
      type TEXT NOT NULL,
      message TEXT,
      data TEXT
    )
  `);

  console.log('[DATABASE] Initialized');

  return db;
}

/**
 * Record a share event
 */
export function recordShare(db, itemIndex, target, success = true, error = null) {
  const stmt = db.prepare(`
    INSERT INTO shares (timestamp, item_index, target, success, error_message)
    VALUES (?, ?, ?, ?, ?)
  `);

  stmt.run(Date.now(), itemIndex, target, success ? 1 : 0, error);

  // Update daily stats
  const today = new Date().toISOString().split('T')[0];
  updateDailyStats(db, today, success ? 'successful_shares' : 'failed_shares', 1);
}

/**
 * Record an event
 */
export function recordEvent(db, type, message, data = null) {
  const stmt = db.prepare(`
    INSERT INTO events (timestamp, type, message, data)
    VALUES (?, ?, ?, ?)
  `);

  stmt.run(Date.now(), type, message, data ? JSON.stringify(data) : null);
}

/**
 * Update daily statistics
 */
export function updateDailyStats(db, date, field, increment = 1) {
  // Ensure row exists
  db.prepare(`
    INSERT OR IGNORE INTO daily_stats (date, total_shares, successful_shares, failed_shares, captcha_encounters, cycles_completed)
    VALUES (?, 0, 0, 0, 0, 0)
  `).run(date);

  // Update field
  const stmt = db.prepare(`
    UPDATE daily_stats
    SET ${field} = ${field} + ?,
        total_shares = successful_shares + failed_shares
    WHERE date = ?
  `);

  stmt.run(increment, date);
}

/**
 * Get shares count for today
 */
export function getSharesToday(db) {
  const today = new Date().toISOString().split('T')[0];

  const result = db.prepare(`
    SELECT total_shares FROM daily_stats WHERE date = ?
  `).get(today);

  return result ? result.total_shares : 0;
}

/**
 * Get shares for last N days
 */
export function getSharesHistory(db, days = 7) {
  const stmt = db.prepare(`
    SELECT date, total_shares, successful_shares, failed_shares, captcha_encounters, cycles_completed
    FROM daily_stats
    WHERE date >= date('now', '-' || ? || ' days')
    ORDER BY date DESC
  `);

  return stmt.all(days);
}

/**
 * Get recent events
 */
export function getRecentEvents(db, limit = 50) {
  const stmt = db.prepare(`
    SELECT timestamp, type, message, data
    FROM events
    ORDER BY timestamp DESC
    LIMIT ?
  `);

  return stmt.all(limit).map(event => ({
    ...event,
    data: event.data ? JSON.parse(event.data) : null,
    timestamp: new Date(event.timestamp).toISOString()
  }));
}

/**
 * Get statistics summary
 */
export function getStatsSummary(db) {
  const today = new Date().toISOString().split('T')[0];

  const todayStats = db.prepare(`
    SELECT * FROM daily_stats WHERE date = ?
  `).get(today) || {
    total_shares: 0,
    successful_shares: 0,
    failed_shares: 0,
    captcha_encounters: 0,
    cycles_completed: 0
  };

  const allTimeShares = db.prepare(`
    SELECT SUM(total_shares) as total FROM daily_stats
  `).get();

  const last7Days = getSharesHistory(db, 7);

  return {
    today: todayStats,
    allTime: {
      totalShares: allTimeShares.total || 0
    },
    last7Days
  };
}

/**
 * Clear old data (keep last 30 days)
 */
export function cleanupOldData(db) {
  // Delete shares older than 30 days
  db.prepare(`
    DELETE FROM shares WHERE timestamp < ?
  `).run(Date.now() - (30 * 24 * 60 * 60 * 1000));

  // Delete events older than 30 days
  db.prepare(`
    DELETE FROM events WHERE timestamp < ?
  `).run(Date.now() - (30 * 24 * 60 * 60 * 1000));

  // Delete daily stats older than 30 days
  db.prepare(`
    DELETE FROM daily_stats WHERE date < date('now', '-30 days')
  `).run();

  console.log('[DATABASE] Cleaned up old data');
}
