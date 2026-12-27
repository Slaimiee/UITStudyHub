#![cfg_attr(target_os = "windows", windows_subsystem = "windows")]

mod agent_store;
mod bridge;
#[cfg(test)]
mod chat_import;
mod loopback;
mod objects;
#[cfg(test)]
mod portable;
mod profiles;
#[cfg(test)]
mod transfer;
mod vault;
use tauri::Manager;

fn main() {
    // Desktop shortcuts start the GUI directly. Never fall through to a personal
    // vault when a test shortcut cannot open the isolated test profile.
    let qa = std::env::args_os().skip(1).any(|arg| arg == "--qa19");
    if qa {
        let safe = std::env::var_os("LOCALAPPDATA")
            .map(std::path::PathBuf::from)
            .is_some_and(|dir| {
                matches!(
                    dir.join("com.slaimiee.uitstudyhub/qa2/vault.json")
                        .try_exists(),
                    Ok(false)
                )
            });
        if !cfg!(debug_assertions) || !safe {
            rfd::MessageDialog::new()
                .set_title("UITStudyHub · QA")
                .set_description(
                    "Không mở được kho thử riêng. Kiểm tra phiên bản ứng dụng và cấu hình kho QA.",
                )
                .show();
            return;
        }
        std::env::set_var("UITSTUDYHUB_TEST", "2");
        std::env::set_var(
            "WEBVIEW2_USER_DATA_FOLDER",
            std::env::temp_dir().join("uitstudyhub-qa18-second-ef22114"),
        );
    }
    tauri::Builder::default()
        .manage(profiles::Owner::default())
        .manage(loopback::Server::default())
        .on_page_load(|webview, _| {
            webview.state::<loopback::Server>().stop_all();
        })
        .setup(move |app| {
            if qa {
                if let Some(window) = app.get_webview_window("main") {
                    window.set_title("UITStudyHub · QA 19 · Kho thử")?;
                }
            }
            app.manage(std::sync::Mutex::new(bridge::VaultState::new(app)?));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            profiles::agent_profiles,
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
