#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod bridge;
mod loopback;
mod objects;
#[cfg(test)]
mod portable;
#[cfg(test)]
mod transfer;
mod vault;
use tauri::Manager;

fn main() {
    tauri::Builder::default()
        .manage(loopback::Server::default())
        .on_page_load(|webview, _| {
            webview.state::<loopback::Server>().stop_all();
        })
        .setup(|app| {
            app.manage(std::sync::Mutex::new(bridge::VaultState::new(app)?));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            loopback::agent_start,
            loopback::agent_health,
            loopback::agent_stop,
            loopback::agent_stop_all,
            loopback::agent_reply,
            bridge::agent_log,
            bridge::agent_restore,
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
