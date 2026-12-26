use crate::{objects, vault};
use serde_json::Value;
use std::{
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{Manager, State};

pub struct VaultState {
    pub(crate) home: PathBuf,
    pub(crate) pending: Option<PathBuf>,
    pub(crate) root: PathBuf,
}
type Store<'a> = State<'a, Mutex<VaultState>>;

impl VaultState {
    pub fn new(app: &tauri::App) -> Result<Self, Box<dyn std::error::Error>> {
        let home = app.path().app_local_data_dir()?;
        #[cfg(debug_assertions)]
        let home = match std::env::var("UITSTUDYHUB_TEST").as_deref() {
            Ok("1") => home.join("qa"),
            Ok("2") => home.join("qa2"),
            _ => home,
        };
        fs::create_dir_all(&home)?;
        let config = home.join("vault.json");
        let root = if config.exists() {
            serde_json::from_slice(&fs::read(&config)?)?
        } else {
            let p = home.join("Study Vault");
            fs::create_dir_all(&p)?;
            p
        };
        Ok(Self {
            home,
            pending: None,
            root,
        })
    }
}
fn access<T>(state: Store<'_>, run: impl FnOnce(&Path) -> Result<T, String>) -> Result<T, String> {
    let guard = state.lock().map_err(|_| "Kho đang bận.")?;
    if guard.pending.is_some() {
        return Err("Đang chuyển kho.".into());
    }
    objects::safe(&guard.root)?;
    run(&guard.root)
}
#[tauri::command]
pub fn vault_path(state: Store<'_>) -> Result<String, String> {
    Ok(state
        .lock()
        .map_err(|_| "Kho đang bận.")?
        .root
        .display()
        .to_string())
}
#[tauri::command]
pub async fn vault_choose(state: Store<'_>) -> Result<bool, String> {
    let Some(dir) = rfd::AsyncFileDialog::new()
        .set_title("Chọn thư mục trống hoặc kho UITStudyHub")
        .pick_folder()
        .await
    else {
        return Ok(false);
    };
    let root = dir.path().to_owned();
    objects::safe(&root)?;
    if !root.join("study.db").is_file()
        && fs::read_dir(&root)
            .map_err(|e| e.to_string())?
            .next()
            .is_some()
    {
        return Err("Hãy chọn thư mục trống hoặc kho đã có study.db.".into());
    }
    let mut s = state.lock().map_err(|_| "Kho đang bận.")?;
    if root == s.root {
        return Ok(false);
    }
    vault::load(&root)?;
    let tmp = s.home.join("vault.next");
    fs::write(&tmp, serde_json::to_vec(&root).map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())?;
    fs::rename(tmp, s.home.join("vault.json")).map_err(|e| e.to_string())?;
    s.pending = Some(root);
    Ok(true)
}
#[tauri::command]
pub fn vault_load(state: Store<'_>) -> Result<Value, String> {
    let mut s = state.lock().map_err(|_| "Kho đang bận.")?;
    if let Some(root) = s.pending.take() {
        s.root = root
    }
    objects::safe(&s.root)?;
    vault::load(&s.root)
}
#[tauri::command]
pub fn vault_save(
    state: Store<'_>,
    data: Value,
    revision: u64,
    audit: Option<String>,
) -> Result<u64, String> {
    access(state, |p| vault::save_logged(p, revision, data, audit))
}
#[tauri::command]
pub fn vault_list(state: Store<'_>) -> Result<Vec<Value>, String> {
    access(state, vault::list)
}
#[tauri::command]
pub fn vault_search(state: Store<'_>, query: String) -> Result<Vec<Value>, String> {
    access(state, |p| vault::search(p, &query))
}
#[tauri::command]
pub fn vault_read(
    state: Store<'_>,
    hash: String,
    start: u64,
    end: Option<u64>,
) -> Result<tauri::ipc::Response, String> {
    access(state, |p| objects::read(p, &hash, start, end)).map(tauri::ipc::Response::new)
}
#[tauri::command]
pub fn vault_stage(
    state: Store<'_>,
    hash: String,
    size: u64,
    offset: u64,
    bytes: Vec<u8>,
) -> Result<(), String> {
    access(state, |p| objects::stage(p, &hash, size, offset, &bytes))
}
#[tauri::command]
pub fn vault_remove(state: Store<'_>, hash: String) -> Result<(), String> {
    access(state, |p| {
        let path = objects::location(p, &hash)?;
        if path.exists() && !vault::retained(p, &hash)? {
            fs::remove_file(path).map_err(|e| e.to_string())?
        }
        Ok(())
    })
}

#[tauri::command]
pub fn agent_log(state: Store) -> Result<Vec<Value>, String> {
    access(state, vault::journal)
}
#[tauri::command]
pub fn agent_restore(state: Store, revision: u64) -> Result<Value, String> {
    access(state, |p| vault::prior(p, revision))
}
