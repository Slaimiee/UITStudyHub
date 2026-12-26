use crate::{agent_store, bridge::VaultState, loopback::Server};
use serde_json::{json, Value};
use std::{fs::File, path::Path, sync::Mutex};
use tauri::{State, WebviewWindow};

type Result<T> = std::result::Result<T, String>;
const BAD: &str = "Cấu hình Agent không hợp lệ.";
const LOCKED: &str = "Kho đang mở ở cửa sổ khác. Chỉ cửa sổ đầu tiên quản lý được MCP.";

#[derive(Default)]
pub struct Owner(Mutex<Option<File>>);

fn read(home: &Path, root: &Path) -> Result<Value> {
    let mut db = agent_store::load(home, root)?;
    if db.is_null() {
        db = json!({"profiles":[],"events":[],"enabled":null});
    }
    if !db["profiles"].is_array() || !db["events"].is_array() {
        return Err(BAD.into());
    }
    Ok(db)
}

fn summary(db: &Value) -> Value {
    let mut summary = db.clone();
    for profile in summary["profiles"].as_array_mut().unwrap() {
        profile.as_object_mut().unwrap().remove("token");
    }
    summary
}

fn validate(g: &Value) -> Result<()> {
    let valid = |v: &Value| {
        v.as_str()
            .is_some_and(|s| !s.trim().is_empty() && s.len() <= 256)
    };
    if !valid(&g["id"])
        || !valid(&g["name"])
        || !valid(&g["course"])
        || !g["auto"].is_boolean()
        || !g["chapters"]
            .as_array()
            .is_some_and(|a| a.len() <= 1 && a.iter().all(valid))
        || !g["permissions"].as_array().is_some_and(|a| {
            !a.is_empty()
                && a.len() <= 5
                && a.iter().all(|p| {
                    matches!(
                        p.as_str(),
                        Some("read" | "materials" | "lessons" | "questions" | "delete")
                    )
                })
        })
    {
        return Err(BAD.into());
    }
    Ok(())
}

fn change(db: &mut Value, action: &str, id: &str) -> Result<()> {
    let profiles = db["profiles"].as_array_mut().unwrap();
    if !profiles.iter().any(|g| g["id"] == id) {
        return Err(BAD.into());
    }
    if action == "revoke" {
        profiles.retain(|g| g["id"] != id);
    }
    if db["enabled"] == id {
        db["enabled"] = Value::Null
    }
    Ok(())
}

#[tauri::command]
pub fn agent_profiles(
    window: WebviewWindow,
    store: State<'_, Mutex<VaultState>>,
    owner: State<'_, Owner>,
    server: State<'_, Server>,
    action: String,
    id: String,
    input: Value,
) -> Result<Value> {
    if window.label() != "main" {
        return Err(BAD.into());
    }
    let mut guard = owner.0.lock().map_err(|_| LOCKED)?;
    let s = store.lock().map_err(|_| LOCKED)?;
    if s.pending.is_some() {
        return Err("Đang chuyển kho.".into());
    }
    let (home, root) = (&s.home, &s.root);
    if guard.is_none() {
        let lock = File::options()
            .create(true)
            .truncate(false)
            .write(true)
            .read(true)
            .open(home.join("agent.lock"))
            .map_err(|_| LOCKED)?;
        lock.try_lock().map_err(|_| LOCKED)?;
        *guard = Some(lock);
    }
    run(home, root, &server, action, id, input, |id, saved| {
        server.open(window, id, saved)
    })
}

fn run(
    home: &Path,
    root: &Path,
    server: &Server,
    action: String,
    id: String,
    input: Value,
    open: impl FnOnce(String, Option<(u16, String)>) -> Result<Value>,
) -> Result<Value> {
    let mut db = read(home, root)?;
    match action.as_str() {
        "list" => return Ok(summary(&db)),
        "event" => {
            let text = input["text"].as_str().ok_or(BAD)?;
            if text.len() > 512 || !input["at"].is_u64() {
                return Err(BAD.into());
            }
            let events = db["events"].as_array_mut().unwrap();
            events.push(json!({"text":text,"at":input["at"]}));
            if events.len() > 60 {
                events.drain(..events.len() - 60);
            }
            agent_store::save(home, root, &db)?;
            return Ok(Value::Null);
        }
        "pause" | "revoke" => {
            let running = db["enabled"] == id;
            change(&mut db, &action, &id)?;
            agent_store::save(home, root, &db)?;
            if running {
                server.stop_all()
            }
            return Ok(summary(&db));
        }
        "start" | "resume" | "rotate" => {}
        _ => return Err(BAD.into()),
    }
    if !db["enabled"].is_null() && db["enabled"] != id {
        return Err("Tắt Agent đang bật trước khi đổi cấu hình.".into());
    }
    let profiles = db["profiles"].as_array_mut().unwrap();
    let pos = profiles.iter().position(|g| g["id"] == id);
    let mut g = if action == "start" {
        validate(&input)?;
        if input["id"] != id
            || pos.is_some()
            || profiles.iter().any(|g| {
                g["name"] == input["name"]
                    && g["course"] == input["course"]
                    && g["chapters"] == input["chapters"]
            })
        {
            return Err("Đã có Agent này trong phạm vi đã chọn. Bật lại cấu hình đã lưu hoặc chọn tên khác.".into());
        }
        if profiles.len() >= 32 {
            return Err("Đã có 32 Agent. Thu hồi cấu hình không dùng trước.".into());
        }
        input
    } else {
        profiles[pos.ok_or(BAD)?].clone()
    };
    validate(&g)?;
    let saved = if action == "resume" {
        Some((
            u16::try_from(g["port"].as_u64().ok_or(BAD)?).map_err(|_| BAD)?,
            g["token"].as_str().ok_or(BAD)?.to_owned(),
        ))
    } else {
        None
    };
    server.stop_all();
    let conn = open(id.clone(), saved)?;
    g["port"] = conn["port"].clone();
    g["token"] = conn["token"].clone();
    if action != "resume"
        && profiles
            .iter()
            .enumerate()
            .any(|(idx, p)| Some(idx) != pos && p["port"] == g["port"])
    {
        server.stop_all();
        return Err("Cổng trùng cấu hình khác. Hãy thử lại.".into());
    }
    if let Some(i) = pos {
        profiles[i] = g.clone()
    } else {
        profiles.push(g.clone())
    }
    db["enabled"] = json!(id);
    if let Err(e) = agent_store::save(home, root, &db) {
        server.stop_all();
        return Err(e);
    }
    let mut view = summary(&db);
    view["current"] = g;
    Ok(view)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn pause_and_forget_are_distinct() {
        let mut db = json!({"enabled":"a","profiles":[{"id":"a","token":"secret"},{"id":"b","token":"secret"}],"events":[]});
        assert!(!summary(&db).to_string().contains("secret"));
        change(&mut db, "revoke", "b").unwrap();
        assert_eq!(db["enabled"], "a");
        change(&mut db, "pause", "a").unwrap();
        assert!(db["enabled"].is_null());
        assert_eq!(db["profiles"][0]["token"], "secret");
        change(&mut db, "revoke", "a").unwrap();
        assert!(db["profiles"].as_array().unwrap().is_empty());
    }

    #[cfg(windows)]
    #[test]
    fn profile_survives_relaunch_and_respects_pause_rotation_and_revoke() {
        let temp = tempfile::tempdir().unwrap();
        let home = temp.path();
        let root = home.join("vault");
        std::fs::create_dir(&root).unwrap();
        let grant = json!({"id":"test","course":"qa","name":"Tester","chapters":["chapter"],"permissions":["read"],"auto":false});
        let execute = |s: &Server, action: &str, input: Value| {
            run(
                home,
                &root,
                s,
                action.into(),
                "test".into(),
                input,
                |id, credentials| s.start_with(id, credentials, |_| false),
            )
        };
        let first = Server::default();
        let started = execute(&first, "start", grant).unwrap();
        execute(&first, "event", json!({"text":"test event","at":1000})).unwrap();
        drop(first);
        let second = Server::default();
        let view = execute(&second, "list", Value::Null).unwrap();
        assert_eq!(view["enabled"], "test");
        assert_eq!(view["events"][0]["at"], 1000);
        assert!(view["profiles"][0].get("token").is_none());
        let resumed = execute(&second, "resume", Value::Null).unwrap();
        assert!(started["current"] == resumed["current"]);
        let paused = execute(&second, "pause", Value::Null).unwrap();
        assert!(paused["enabled"].is_null());
        assert!(execute(&second, "list", Value::Null).unwrap()["enabled"].is_null());
        let rotated = execute(&second, "rotate", Value::Null).unwrap();
        assert!(rotated["current"]["token"] != resumed["current"]["token"]);
        execute(&second, "revoke", Value::Null).unwrap();
        assert!(execute(&second, "resume", Value::Null).is_err());
    }
}
