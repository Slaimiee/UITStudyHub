use crate::{objects,vault};
use serde_json::Value;
#[test]
#[ignore = "requires the synthetic desktop commands from tests/agent-vault.test.ts"]
fn chat_import_undo() {
    let cmd: Value = serde_json::from_str(&std::env::var("UIT_QA_CHAT_COMMANDS").unwrap()).unwrap();
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let original = &cmd["original"];
    let save = &cmd["save"];
    let stage = &cmd["stage"];
    let bytes: Vec<u8> = serde_json::from_value(stage["bytes"].clone()).unwrap();
    assert_eq!(bytes, include_bytes!("../../tests/fixtures/instant19.txt"));
    let hash = stage["hash"].as_str().unwrap();
    let rev = save["revision"].as_u64().unwrap();
    let audit = save["audit"].as_str().unwrap();
    let next = &save["data"];
    assert_eq!(vault::save(root, 0, original.clone()).unwrap(), rev);
    assert!(vault::save_logged(root, rev, next.clone(), Some(audit.into())).is_err());
    assert!(vault::journal(root).unwrap().is_empty());
    objects::stage(root, hash, stage["size"].as_u64().unwrap(), stage["offset"].as_u64().unwrap(), &bytes).unwrap();
    assert_eq!(vault::save_logged(root, rev, next.clone(), Some(audit.into())).unwrap(), 2);
    let loaded = vault::load(root).unwrap();
    assert_eq!(loaded["data"], *next);
    assert_eq!(next["notes"][0]["cards"].as_array().unwrap().len() as u64, cmd["cards"].as_u64().unwrap());
    assert_eq!(next["docs"][0]["lesson"], next["notes"][0]["id"]);
    assert_eq!(objects::read(root, hash, 0, None).unwrap(), bytes);
    let logs = vault::journal(root).unwrap();
    assert_eq!(logs.len(), 1);
    assert_eq!(logs[0]["label"], audit);
    assert_eq!(logs[0]["undo"], true);
    let prior = vault::prior(root, 2).unwrap();
    assert_eq!(prior, *original);
    assert_eq!(vault::save_logged(root, 2, prior, Some("Undo 2".into())).unwrap(), 3);
    assert_eq!(vault::load(root).unwrap()["data"], *original);
    assert!(vault::prior(root, 2).is_err());
    assert!(vault::save(root, 2, next.clone()).is_err());
    assert_eq!(vault::prior(root, 3).unwrap(), *next);
    println!("Verified chat import, reopen, undo and stale refusal");
}
