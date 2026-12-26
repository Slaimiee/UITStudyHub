use crate::{objects, vault};
use serde_json::{json, Value};
use std::{collections::HashSet, fs, path::Path};
fn check(dir: &Path, data: &Value) {
    let mut seen = HashSet::new();
    for doc in data["docs"].as_array().unwrap() {
        let h = doc["hash"].as_str().unwrap();
        if h.is_empty() || !seen.insert(h) {
            continue;
        }
        assert_eq!(
            objects::read(dir, h, 0, None).unwrap().len() as u64,
            doc["size"].as_u64().unwrap()
        );
    }
    assert!(vault::load(dir).unwrap()["data"].eq(data));
}
fn roundtrip(data: Value, bytes: &[u8]) {
    let tmp = tempfile::tempdir().unwrap();
    let src = tmp.path().join("source");
    fs::create_dir(&src).unwrap();
    let mut pos = 0;
    let mut seen = HashSet::new();
    for doc in data["docs"].as_array().unwrap() {
        let h = doc["hash"].as_str().unwrap();
        if h.is_empty() || !seen.insert(h) {
            continue;
        }
        let size = doc["size"].as_u64().unwrap();
        for (i, chunk) in bytes[pos..pos + size as usize].chunks(262144).enumerate() {
            objects::stage(&src, h, size, i as u64 * 262144, chunk).unwrap()
        }
        pos += size as usize;
    }
    assert_eq!(pos, bytes.len());
    vault::save(&src, 0, data.clone()).unwrap();
    check(&src, &data);
    let target = tmp.path().join("Bản sao khác");
    fs::rename(src, &target).unwrap();
    check(&target, &data);
    assert_eq!(vault::list(&target).unwrap().len(), seen.len());
    println!(
        "Restored {} files and {} lessons",
        seen.len(),
        data["notes"].as_array().unwrap().len()
    );
}
#[test]
fn relocate_workspace() {
    let bytes = vec![42u8; 262145];
    use sha2::{Digest, Sha256};
    let hash = vault::hex(&Sha256::digest(&bytes));
    let source = json!({"id":"pdf","course":"c","type":"PDF","hash":hash,"size":bytes.len()});
    roundtrip(
        json!({"version":5,"courses":[{"id":"c","name":"C","code":"C","chapters":[]}],"docs":[source],"notes":[],"questions":[],"exams":[]}),
        &bytes,
    )
}
#[test]
#[ignore = "requires a user-selected local backup"]
fn verify_local_pack() {
    let b = fs::read(std::env::var_os("UITPACK_TEST").unwrap()).unwrap();
    let pos = 4 + u32::from_be_bytes(b[..4].try_into().unwrap()) as usize;
    let data = serde_json::from_slice(&b[4..pos]).unwrap();
    roundtrip(data, &b[pos..])
}
