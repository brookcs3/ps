// Prevents additional console window on Windows in release builds
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;

use tauri::Manager;
use commands::AppState;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            // Initialize app state
            let state = AppState::default();
            app.manage(state);

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::start_automation,
            commands::stop_automation,
            commands::pause_automation,
            commands::resume_automation,
            commands::get_stats,
            commands::update_config,
            commands::save_credentials,
            commands::load_credentials,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
