# Poshmark Share Bot

**Educational proof-of-concept desktop application for automated Poshmark sharing.**

⚠️ **IMPORTANT DISCLAIMER** ⚠️

This project is for **educational purposes only** to demonstrate:
- Browser automation techniques with Playwright
- Desktop application development with Tauri
- Anti-detection strategies for web scraping
- Real-time IPC communication between Rust and Node.js

**Using this tool violates Poshmark's Terms of Service.** While enforcement is minimal (share jail only, no documented permanent bans), you use this at your own risk. This is a **proof-of-concept** for learning - not recommended for production use on active selling accounts.

---

## Features

### ✨ Core Functionality
- **Automated Closet Sharing**: Share your entire closet at customizable intervals
- **Smart Scheduling**: Only share during peak hours (9 AM - 8 PM PT)
- **Party Sharing**: Automatically share to Posh Parties (9 AM, 12 PM, 4 PM, 7 PM PT)
- **Community Engagement**: Share others' items to reduce bot detection
- **CAPTCHA Detection**: Pauses when CAPTCHA appears, alerts user to solve

### 🛡️ Safety Features
- **Daily Limit Enforcement**: Auto-pause at 8,500 shares (before 9,500 share jail threshold)
- **Progressive Slowdown**: Automatically increases delays when approaching limits
- **CAPTCHA Rate Monitoring**: Pauses if too many CAPTCHAs encountered
- **Session Persistence**: Saves login session to avoid repeated logins

### 🎭 Detection Avoidance
- **Playwright Stealth Plugin**: Removes WebDriver flags, fixes fingerprinting
- **Headed Browser Mode**: Runs visible Chrome (not headless)
- **Gaussian Timing Randomization**: Natural variance in delays (not robotic)
- **Occasional Pauses**: Random 5-15s pauses simulate human distraction
- **Natural Mouse Movements**: Bezier curve mouse paths

### 📊 Statistics & Monitoring
- **Real-time Activity Log**: See every action as it happens
- **Daily/Weekly Charts**: Track shares over time
- **CAPTCHA Trend Analysis**: Monitor detection rates
- **Success Rate Metrics**: Track failed vs successful shares

---

## Screenshots

*TODO: Add screenshots of the application*

---

## Architecture

```
┌─────────────────────────────────────┐
│     Tauri Desktop App (Rust)        │
│  - System tray integration          │
│  - Native notifications             │
│  - IPC coordinator                  │
└───────────────┬─────────────────────┘
                │
    ┌───────────┴────────────┐
    │                        │
    ▼                        ▼
┌─────────────┐    ┌──────────────────┐
│  React UI   │    │  Node.js Sidecar │
│  Frontend   │    │  (Automation)    │
│             │    │                  │
│ - Control   │    │ - Playwright     │
│   Panel     │◄───┤ - Sharing Logic  │
│ - Settings  │IPC │ - CAPTCHA Handle │
│ - Activity  │    │ - Stats Tracking │
│   Log       │    └──────────────────┘
│ - Charts    │              │
└─────────────┘              │ Controls
                             ▼
                    ┌────────────────┐
                    │ Chrome Browser │
                    │  (Playwright)  │
                    └────────────────┘
```

**Tech Stack:**
- **Desktop Framework**: Tauri 1.5 (Rust backend + React frontend)
- **Automation Engine**: Node.js + Playwright + Stealth Plugin
- **UI**: React 18 + TailwindCSS + Recharts
- **Database**: SQLite (via better-sqlite3)
- **Build Tool**: Vite

---

## Prerequisites

### Required Software

1. **Node.js 18+**
   ```bash
   node --version  # Should be v18.0.0 or higher
   ```

2. **Rust & Cargo** (for Tauri)
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```

3. **System Dependencies** (for Tauri)

   **macOS:**
   ```bash
   xcode-select --install
   ```

   **Windows:**
   - [Microsoft Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
   - [WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) (usually pre-installed on Windows 11)

   **Linux (Ubuntu/Debian):**
   ```bash
   sudo apt update
   sudo apt install libwebkit2gtk-4.0-dev \
       build-essential \
       curl \
       wget \
       libssl-dev \
       libgtk-3-dev \
       libayatana-appindicator3-dev \
       librsvg2-dev
   ```

---

## Installation

### 1. Clone or Download Project

```bash
cd ~/Desktop/poshmark-share-bot
```

### 2. Install Dependencies

**Root project (React + Tauri):**
```bash
npm install
```

**Automation engine:**
```bash
cd automation
npm install
cd ..
```

### 3. Install Playwright Browsers

```bash
cd automation
npx playwright install chrome
cd ..
```

---

## Configuration

### 1. Set Up Credentials

On first launch, you'll be prompted to enter:
- **Poshmark Username**: Your Poshmark @username
- **Password**: Your account password

⚠️ **Security Note**: Credentials are stored in **plain text** locally (`automation/credentials.json`). This is for educational purposes only. **Use a test account**, not your primary Poshmark account.

### 2. Configure Settings

Access **Settings** in the app to customize:

**Sharing Settings:**
- Daily Share Target (default: 8,000)
- Share Delay (default: 5 seconds with ±30% randomization)
- Posh Party sharing (enabled by default)
- Community engagement (share 10 others' items per hour)

**Schedule:**
- Active hours (default: 9 AM - 8 PM PT)
- Timezone (default: America/Los_Angeles)

**Safety:**
- Pause at share count (default: 8,500)
- Slow down at share count (default: 7,500)
- Max CAPTCHAs per day (default: 5)

---

## Usage

### Development Mode

Run the app in development mode with hot-reload:

```bash
npm run tauri:dev
```

This will:
1. Start Vite dev server (React UI)
2. Launch Tauri app window
3. Enable hot-reload for UI changes

### Production Build

Build standalone executables:

```bash
npm run tauri:build
```

Outputs:
- **macOS**: `src-tauri/target/release/bundle/dmg/Poshmark Share Bot_1.0.0_x64.dmg`
- **Windows**: `src-tauri/target/release/bundle/msi/Poshmark Share Bot_1.0.0_x64_en-US.msi`
- **Linux**: `src-tauri/target/release/bundle/deb/poshmark-share-bot_1.0.0_amd64.deb`

### Running the Automation

1. **Launch the app**
   ```bash
   npm run tauri:dev
   ```

2. **Configure credentials** (Settings → Credentials tab)

3. **Adjust settings** if desired (Settings → Sharing/Schedule/Safety tabs)

4. **Click "Start Automation"**

5. **Monitor progress** in the Activity Log

6. **Watch for CAPTCHAs** - If one appears:
   - Browser window will come to front
   - Solve the CAPTCHA manually
   - Automation resumes automatically

### System Tray

The app runs in the system tray:
- **Show/Hide**: Toggle main window visibility
- **Quit**: Stop automation and exit app

---

## How It Works

### Automation Flow

1. **Initialization**
   - Launch Chrome browser with stealth plugins
   - Restore saved session or login with credentials
   - Verify login success

2. **Share Cycle**
   - Navigate to your closet (`poshmark.com/closet/username`)
   - Scroll to load all items (lazy loading)
   - For each item:
     - Click share button
     - Select target (My Followers or Party)
     - Wait with smart delay (Gaussian randomization)
     - Check for CAPTCHA every 10 items

3. **Safety Checks**
   - Check daily share count
   - Slow down if approaching limit
   - Pause if limit reached or too many CAPTCHAs

4. **Next Cycle**
   - Calculate next cycle time (based on closet size and daily target)
   - Wait until next scheduled run
   - Repeat

### Detection Avoidance Techniques

**Browser Fingerprinting:**
- Runs real Chrome (not headless)
- Stealth plugin removes `navigator.webdriver = true` flag
- Fixes WebGL, canvas, plugin detection inconsistencies

**Behavioral Patterns:**
- **Gaussian timing**: Delays follow normal distribution (not fixed intervals)
- **Position-based slowdown**: Slower at start/end of cycles (mimics human fatigue)
- **Occasional pauses**: Random 5-15s pauses (5% probability per item)
- **Natural mouse movements**: Bezier curve paths to buttons
- **Variable scrolling**: Random speeds with mid-scroll pauses

**Session Management:**
- Saves cookies/localStorage after login
- Reuses session on next launch (avoids repeated logins)
- Session expires after 7 days

---

## Troubleshooting

### "Failed to start automation: spawn node ENOENT"

**Cause**: Node.js not found in PATH

**Fix**:
```bash
which node  # Should output path like /usr/local/bin/node
```

If empty, ensure Node.js is installed and in PATH.

### "Login failed - check credentials"

**Causes**:
1. Incorrect username/password
2. CAPTCHA on login page
3. Poshmark account locked/suspended

**Fix**:
- Verify credentials in Settings
- If CAPTCHA appears during login, solve it manually
- Try logging in via browser first to verify account status

### "CAPTCHA detected" repeating constantly

**Cause**: Sharing too aggressively

**Fix**:
1. Stop automation
2. Settings → Sharing → Increase "Share Delay" to 8-10 seconds
3. Settings → Safety → Decrease "Daily Share Target" to 6,000
4. Wait 24 hours before resuming

### Browser window not appearing

**Cause**: Playwright might be in headless mode (shouldn't happen with current config)

**Fix**: Check `automation/browser.js` line 16:
```javascript
headless: false, // Ensure this is false
```

### Share jail (shares not posting)

**Symptom**: Shares appear to work but don't actually post

**Cause**: Exceeded ~9,500 shares in 24 hours

**Fix**:
- Stop automation immediately
- Wait 24 hours
- Resume with lower daily target (7,000)

### Database errors

**Fix**: Delete `automation/stats.db` and restart app (will reset statistics)

---

## Safety Best Practices

### For Educational Use

1. **Use a test account** - Create a separate Poshmark account with a few test items
2. **Don't use on your primary selling account** - Risk of share jail or future policy changes
3. **Monitor the first few cycles** - Watch for errors or unexpected behavior
4. **Solve CAPTCHAs promptly** - Don't let them pile up

### Optimal Configuration (Minimal Detection Risk)

```json
{
  "dailyShareTarget": 7000,
  "shareDelaySeconds": 5,
  "randomizeTiming": true,
  "randomizationPercent": 30,
  "schedule": {
    "enabled": true,
    "activeHours": [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]
  },
  "communityEngagement": {
    "enabled": true,
    "shareOthersPerHour": 10
  },
  "safety": {
    "pauseAtShareCount": 8000,
    "slowDownAtShareCount": 7000
  }
}
```

### What to Avoid

❌ **Don't**:
- Run 24/7 continuously
- Share at exactly the same time every day
- Only share your own closet (no community engagement)
- Ignore CAPTCHAs for extended periods
- Exceed 8,500 shares per day
- Use on account with valuable reputation

✅ **Do**:
- Run during peak hours only (9 AM - 8 PM PT)
- Vary timing slightly day-to-day
- Mix in community sharing
- Solve CAPTCHAs within 5-10 minutes
- Stay under 8,000 shares per day
- Use test account for learning

---

## Known Limitations

1. **Poshmark UI Changes**: If Poshmark updates their UI, selectors in `automation/sharing.js` may need updates

2. **CAPTCHA Solving**: Cannot automatically solve CAPTCHAs (requires manual intervention)

3. **Share Jail Detection**: App can't detect share jail until it happens (no pre-warning from Poshmark)

4. **Closet Size**: Very large closets (2,000+ items) may hit daily limits with just 4-5 share cycles

5. **Platform-Specific**: Only tested on macOS. Windows/Linux may have minor issues with Tauri/Playwright

---

## Development

### Project Structure

```
poshmark-share-bot/
├── automation/              # Node.js automation engine
│   ├── index.js            # Main coordinator (IPC with Tauri)
│   ├── browser.js          # Playwright initialization
│   ├── sharing.js          # Core sharing logic
│   ├── timing.js           # Smart delay calculations
│   ├── captcha.js          # CAPTCHA detection/handling
│   ├── session.js          # Session persistence
│   ├── database.js         # SQLite stats tracking
│   └── utils.js            # Helper functions
│
├── src/                    # React frontend
│   ├── App.jsx             # Main app component
│   ├── main.jsx            # Entry point
│   ├── styles.css          # Global styles + Tailwind
│   └── components/
│       ├── ControlPanel.jsx   # Start/stop controls
│       ├── ActivityLog.jsx    # Real-time event log
│       ├── Statistics.jsx     # Charts and metrics
│       └── Settings.jsx       # Configuration UI
│
├── src-tauri/              # Tauri backend (Rust)
│   ├── src/
│   │   ├── main.rs         # Tauri app initialization
│   │   └── commands.rs     # IPC command handlers
│   ├── Cargo.toml          # Rust dependencies
│   └── tauri.conf.json     # Tauri configuration
│
├── package.json            # Root dependencies
├── vite.config.js          # Vite configuration
├── tailwind.config.js      # Tailwind configuration
└── README.md               # This file
```

### Adding New Features

**Example: Add "Follow Users" Automation**

1. **Create logic in `automation/following.js`:**
   ```javascript
   export async function followUsers(page, count) {
     // Implementation
   }
   ```

2. **Add command to `src-tauri/src/commands.rs`:**
   ```rust
   #[tauri::command]
   pub async fn start_following(count: u32) -> Result<String, String> {
     // Send command to automation process
   }
   ```

3. **Add UI button in `src/components/ControlPanel.jsx`:**
   ```jsx
   <button onClick={() => invoke('start_following', { count: 50 })}>
     Follow 50 Users
   </button>
   ```

---

## FAQ

**Q: Will I get banned for using this?**
A: No documented permanent bans exist. Worst case is "share jail" (temporary 24-hour sharing restriction). However, Poshmark's ToS prohibits automation, so use at your own risk.

**Q: Can I run this on a VPS/cloud server?**
A: No. Playwright requires a display server. Use a desktop machine (macOS/Windows/Linux with GUI).

**Q: Does this work for Posh Parties?**
A: Yes. Enable "Share to Posh Parties" in Settings, and it will auto-share to parties at 9 AM, 12 PM, 4 PM, and 7 PM PT.

**Q: How many shares per day should I target?**
A: Recommended: 7,000-8,000. This stays well below the ~9,500 share jail threshold while providing good visibility.

**Q: Can I share other users' closets?**
A: Not currently implemented, but you could extend `automation/sharing.js` to support this.

**Q: Is this faster than manual sharing?**
A: Yes. Manual sharing ~20 items/minute = 1,200/hour. This bot does ~720/hour (5s delay) but runs unattended for 12 hours = 8,640 shares while you sleep.

---

## Contributing

This is an educational proof-of-concept. Contributions are welcome for:
- Bug fixes
- Detection avoidance improvements
- UI/UX enhancements
- Documentation improvements

**Please do not**:
- Add features that encourage ToS violations beyond educational scope
- Remove safety limits or warnings
- Distribute as a commercial product

---

## License

MIT License - See LICENSE file for details.

**Use Responsibly**: This tool is for educational purposes only. The authors are not responsible for any misuse or account restrictions resulting from using this software.

---

## Acknowledgments

- **Playwright Team**: For excellent browser automation tools
- **Tauri Team**: For lightweight desktop framework
- **Poshmark Seller Community**: For sharing automation experiences (research purposes)

---

## Disclaimer (Again, Because It's Important)

⚠️ **THIS SOFTWARE VIOLATES POSHMARK'S TERMS OF SERVICE** ⚠️

By using this software, you acknowledge:
1. This is for **educational purposes only**
2. Automated sharing violates Poshmark's Community Guidelines
3. You use this at **your own risk**
4. Authors are **not liable** for any account restrictions
5. This is **not recommended** for production use on active selling accounts
6. You should **test on a separate account** only

**Enforcement Reality** (as of 2025):
- No documented permanent bans for automation
- "Share jail" (24-hour restriction) is the main consequence
- CAPTCHAs are the primary detection mechanism
- Poshmark could change policies at any time

**Use this as a learning tool** to understand browser automation, anti-detection techniques, and desktop app development - not as a production tool for your business.

---

**Happy Learning! 🚀**

For issues or questions, please open an issue on GitHub.
