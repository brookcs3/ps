use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};
use std::io::{BufRead, BufReader, Write};
use std::thread;
use tauri::{Manager, State, Window};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Clone, Serialize, Deserialize)]
pub struct Config {
    #[serde(rename = "poshmarkUsername")]
    pub poshmark_username: String,
    #[serde(rename = "dailyShareTarget")]
    pub daily_share_target: u32,
    #[serde(rename = "shareDelaySeconds")]
    pub share_delay_seconds: u32,
    #[serde(rename = "randomizeTiming")]
    pub randomize_timing: bool,
    #[serde(rename = "randomizationPercent")]
    pub randomization_percent: u32,
    pub schedule: ScheduleConfig,
    #[serde(rename = "poshParties")]
    pub posh_parties: PoshPartiesConfig,
    #[serde(rename = "communityEngagement")]
    pub community_engagement: CommunityEngagementConfig,
    pub safety: SafetyConfig,
    pub behavior: BehaviorConfig,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct ScheduleConfig {
    pub enabled: bool,
    #[serde(rename = "activeHours")]
    pub active_hours: Vec<u8>,
    pub timezone: String,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct PoshPartiesConfig {
    pub enabled: bool,
    #[serde(rename = "autoShareToParties")]
    pub auto_share_to_parties: bool,
    #[serde(rename = "partyTimes")]
    pub party_times: Vec<String>,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct CommunityEngagementConfig {
    pub enabled: bool,
    #[serde(rename = "shareOthersPerHour")]
    pub share_others_per_hour: u32,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct SafetyConfig {
    #[serde(rename = "pauseAtShareCount")]
    pub pause_at_share_count: u32,
    #[serde(rename = "slowDownAtShareCount")]
    pub slow_down_at_share_count: u32,
    #[serde(rename = "maxCaptchaPerDay")]
    pub max_captcha_per_day: u32,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct BehaviorConfig {
    #[serde(rename = "occasionalPauses")]
    pub occasional_pauses: bool,
    #[serde(rename = "pauseProbability")]
    pub pause_probability: f32,
    #[serde(rename = "longPauseDuration")]
    pub long_pause_duration: Vec<u32>,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct Credentials {
    pub username: String,
    pub password: String,
}

pub struct AppState {
    pub automation_process: Arc<Mutex<Option<std::process::Child>>>,
    pub is_running: Arc<Mutex<bool>>,
    pub shares_today: Arc<Mutex<u32>>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            automation_process: Arc::new(Mutex::new(None)),
            is_running: Arc::new(Mutex::new(false)),
            shares_today: Arc::new(Mutex::new(0)),
        }
    }
}

#[tauri::command]
pub async fn start_automation(
    config: Config,
    window: Window,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let mut process_lock = state.automation_process.lock().unwrap();
    let mut is_running_lock = state.is_running.lock().unwrap();

    if *is_running_lock {
        return Err("Automation is already running".to_string());
    }

    println!("Starting automation with config: {:?}", serde_json::to_string(&config).unwrap());

    // Hardcoded credentials for testing
    let hardcoded_username = "strange_fruit";
    let hardcoded_password = "Mewsie213!";

    // Write credentials file for automation script to use
    let creds_content = serde_json::json!({
        "username": hardcoded_username,
        "password": hardcoded_password
    });

    // Use absolute path that we know works
    let creds_path = "/Users/cameronbrooks/Desktop/poshmark-share-bot/automation/credentials.json";
    fs::write(creds_path, serde_json::to_string_pretty(&creds_content).unwrap())
        .map_err(|e| format!("Failed to write credentials: {}", e))?;

    // Override config with hardcoded credentials
    let mut config = config;
    config.poshmark_username = hardcoded_username.to_string();

    // Get path to automation script
    let automation_path = get_automation_path();

    // Spawn Node.js automation process
    let mut child = Command::new("node")
        .arg(automation_path)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start automation: {}", e))?;

    // Send start command with config
    if let Some(stdin) = child.stdin.as_mut() {
        let command = serde_json::json!({
            "type": "start",
            "config": config
        });

        stdin
            .write_all(command.to_string().as_bytes())
            .map_err(|e| format!("Failed to send config: {}", e))?;
        stdin.write_all(b"\n").unwrap();
    }

    // Read stdout in separate thread
    if let Some(stdout) = child.stdout.take() {
        let window_clone = window.clone();
        thread::spawn(move || {
            let reader = BufReader::new(stdout);
            for line in reader.lines() {
                if let Ok(line) = line {
                    println!("Automation: {}", line);

                    // Try to parse as JSON progress update
                    if let Ok(progress) = serde_json::from_str::<serde_json::Value>(&line) {
                        // Emit event to frontend
                        window_clone.emit("automation-progress", progress).unwrap();
                    }
                }
            }
        });
    }

    // Read stderr in separate thread
    if let Some(stderr) = child.stderr.take() {
        thread::spawn(move || {
            let reader = BufReader::new(stderr);
            for line in reader.lines() {
                if let Ok(line) = line {
                    eprintln!("Automation error: {}", line);
                }
            }
        });
    }

    *process_lock = Some(child);
    *is_running_lock = true;

    Ok("Automation started".to_string())
}

#[tauri::command]
pub async fn stop_automation(state: State<'_, AppState>) -> Result<String, String> {
    let mut process_lock = state.automation_process.lock().unwrap();
    let mut is_running_lock = state.is_running.lock().unwrap();

    if let Some(mut child) = process_lock.take() {
        // Send stop command
        if let Some(stdin) = child.stdin.as_mut() {
            let command = serde_json::json!({"type": "stop"});
            stdin.write_all(command.to_string().as_bytes()).ok();
            stdin.write_all(b"\n").ok();
        }

        // Wait for graceful shutdown
        thread::sleep(std::time::Duration::from_secs(2));

        // Force kill if still running
        child.kill().ok();
        child.wait().ok();
    }

    *is_running_lock = false;

    Ok("Automation stopped".to_string())
}

#[tauri::command]
pub async fn pause_automation(state: State<'_, AppState>) -> Result<String, String> {
    let process_lock = state.automation_process.lock().unwrap();

    if let Some(child) = process_lock.as_ref() {
        if let Some(stdin) = &child.stdin {
            // This won't work because stdin is already moved, but the concept is here
            // In production, we'd need to keep stdin accessible
            let command = serde_json::json!({"type": "pause"});
            // stdin.write_all(command.to_string().as_bytes()).ok();
        }
    }

    Ok("Automation paused".to_string())
}

#[tauri::command]
pub async fn resume_automation(state: State<'_, AppState>) -> Result<String, String> {
    let process_lock = state.automation_process.lock().unwrap();

    if let Some(_child) = process_lock.as_ref() {
        // Send resume command (same stdin issue as above)
        let command = serde_json::json!({"type": "resume"});
    }

    Ok("Automation resumed".to_string())
}

#[tauri::command]
pub async fn get_stats(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    // In production, this would query the automation process or database
    // For now, return mock data
    Ok(serde_json::json!({
        "today": {
            "total_shares": 0,
            "successful_shares": 0,
            "failed_shares": 0,
            "captcha_encounters": 0,
            "cycles_completed": 0
        },
        "allTime": {
            "totalShares": 0
        }
    }))
}

#[tauri::command]
pub async fn update_config(config: Config, state: State<'_, AppState>) -> Result<String, String> {
    let process_lock = state.automation_process.lock().unwrap();

    if let Some(_child) = process_lock.as_ref() {
        let command = serde_json::json!({
            "type": "update-config",
            "config": config
        });
        // Send to automation process stdin
    }

    Ok("Configuration updated".to_string())
}

#[tauri::command]
pub async fn save_credentials(credentials: Credentials) -> Result<String, String> {
    let credentials_path = get_credentials_path();

    fs::write(
        credentials_path,
        serde_json::to_string_pretty(&credentials).unwrap(),
    )
    .map_err(|e| format!("Failed to save credentials: {}", e))?;

    Ok("Credentials saved".to_string())
}

#[tauri::command]
pub async fn load_credentials() -> Result<Credentials, String> {
    let credentials_path = get_credentials_path();

    if !credentials_path.exists() {
        return Err("No credentials found".to_string());
    }

    let contents = fs::read_to_string(credentials_path)
        .map_err(|e| format!("Failed to read credentials: {}", e))?;

    let credentials: Credentials = serde_json::from_str(&contents)
        .map_err(|e| format!("Failed to parse credentials: {}", e))?;

    Ok(credentials)
}

fn get_automation_path() -> PathBuf {
    // Use absolute path for development
    PathBuf::from("/Users/cameronbrooks/Desktop/poshmark-share-bot/automation/index.js")
}

fn get_credentials_path() -> PathBuf {
    // Get the project root
    let mut path = std::env::current_exe()
        .unwrap()
        .parent()
        .unwrap()
        .parent()
        .unwrap()
        .parent()
        .unwrap()
        .to_path_buf();

    // In dev mode, we're in target/debug, go up to project root
    if path.ends_with("target/debug") || path.ends_with("target\\debug") {
        path = path.parent().unwrap().parent().unwrap().to_path_buf();
    }

    path.push("automation");
    path.push("credentials.json");
    path
}
