#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod bridge;
mod objects;
#[cfg(test)]
mod portable;
#[cfg(test)]
mod transfer;
mod vault;
use tauri::Manager;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            app.manage(std::sync::Mutex::new(bridge::VaultState::new(app)?));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            bridge::vault_load,
            bridge::vault_save,
            bridge::vault_list,
            bridge::vault_path,
            bridge::vault_choose,
            bridge::vault_stage,
            bridge::vault_read,
            bridge::vault_remove,
            bridge::vault_search
        ])
        .run(tauri::generate_context!())
        .expect("UITStudyHub desktop startup failed");
}
