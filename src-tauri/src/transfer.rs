use crate::{objects, vault};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{fs, path::PathBuf};
const TEXT: &[u8] = b"UITStudyHub synthetic portable fixture 18\n";
fn fixture() -> Value {
    let hash = vault::hex(&Sha256::digest(TEXT));
    json!({"version":5,"questions":[],"exams":[],"tasks":[],"runs":[],"current":"lesson",
        "courses":[{"id":"course","code":"DEMO","name":"Kho thử","term":"HK1","archived":false,"chapters":[{"id":"chapter","name":"Chương một"}]}],
        "notes":[{"id":"lesson","chapter":"chapter","title":"Điện toán","body":"Bài học mẫu để đối chiếu khi chuyển máy.","position":0,
        "cards":[{"id":"card","prompt":"Một cộng hai?","answer":"Ba","attempts":[{"at":1700000000000u64,"remembered":true}]}]}],
        "readLessons":["lesson"],
        "docs":[{"id":"doc","course":"course","lesson":"lesson","title":"Ví dụ","source":"UITStudyHub","rights":"Cá nhân","type":"Văn bản","hash":hash,"size":TEXT.len(),"name":"example.txt","url":"","page":1,"start":0,"end":0,"resume":0,"memo":""}]
    })
}
#[test]
#[ignore = "generate a synthetic transfer fixture in a new directory only"]
fn prepare_transfer() {
    let root = PathBuf::from(std::env::var_os("UIT_TRANSFER_OUT").unwrap());
    fs::create_dir(&root).unwrap();
    let data = fixture();
    objects::stage(
        &root,
        data["docs"][0]["hash"].as_str().unwrap(),
        TEXT.len() as u64,
        0,
        TEXT,
    )
    .unwrap();
    let mut first = data.clone();
    first["readLessons"] = json!([]);
    vault::save(&root, 0, first).unwrap();
    vault::save(&root, 1, data).unwrap();
}
#[test]
#[ignore = "run against a disposable copy from a different host"]
fn verify_transfer() {
    let root = PathBuf::from(std::env::var_os("UIT_TRANSFER_IN").unwrap());
    let data = fixture();
    assert!(root.join("study.db").is_file());
    assert!(root.join("Backups/revision-1.json").is_file());
    let row = vault::load(&root).unwrap();
    assert_eq!(row["revision"], 2);
    assert!(row["data"] == data);
    let h = data["docs"][0]["hash"].as_str().unwrap();
    assert_eq!(objects::read(&root, h, 0, None).unwrap(), TEXT);
    assert_eq!(
        vault::search(&root, "dien toan").unwrap()[0]["id"],
        "lesson"
    );
    let mut changed = data.clone();
    changed["notes"][0]["body"] = json!("Đã khôi phục thành công");
    assert_eq!(vault::save(&root, 2, changed.clone()).unwrap(), 3);
    assert!(vault::load(&root).unwrap()["data"] == changed);
    println!("Verified transferred SQLite, attachment, lesson, review history, search, revision and reopen.");
}
