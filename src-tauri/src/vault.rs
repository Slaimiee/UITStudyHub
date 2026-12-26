//! SQLite is authoritative. No user-supplied identifier is interpreted as a path.
//! Portable snapshots and Markdown are projections, never executable inputs.
use rusqlite::{params, Connection, OptionalExtension, TransactionBehavior};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, HashSet},
    fs::{self, File, Metadata, OpenOptions},
    io::{self, Read, Write},
    path::{Component, Path, PathBuf},
};

type Result<T> = std::result::Result<T, String>;
const HISTORY: u64 = 5;
const INVALID: &str = "Dữ liệu học tập không hợp lệ.";
const UNSAFE: &str = "Kho có liên kết hoặc đường dẫn không an toàn.";
const OBJECT_ERROR: &str = "Tệp gốc bị thiếu hoặc thay đổi. Hãy khôi phục từ bản sao đầy đủ.";

fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}

fn linked(m: &Metadata) -> bool {
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if m.file_attributes() & 0x400 != 0 {
            return true;
        }
    }
    m.file_type().is_symlink()
}

fn inspect(path: &Path, dir: bool) -> Result<Option<Metadata>> {
    match path.symlink_metadata() {
        Ok(m) if !linked(&m) && (if dir { m.is_dir() } else { m.is_file() }) => Ok(Some(m)),
        Ok(_) => Err(UNSAFE.into()),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(err(e)),
    }
}

fn directory(path: &Path) -> Result<()> {
    if inspect(path, true)?.is_none() {
        fs::create_dir(path).map_err(err)?;
    }
    Ok(())
}

fn open(root: &Path) -> Result<Connection> {
    if !root.is_absolute() || root.components().any(|c| c == Component::ParentDir) {
        return Err(UNSAFE.into());
    }
    for part in root.ancestors() {
        inspect(part, true)?.ok_or(UNSAFE)?;
    }
    for name in [
        "study.db",
        "study.db-journal",
        "study.db-shm",
        "study.db-wal",
    ] {
        inspect(&root.join(name), false)?;
    }
    for name in ["Objects", "Workspace", "Backups"] {
        inspect(&root.join(name), true)?;
    }
    let db = Connection::open(root.join("study.db")).map_err(err)?;
    db.execute_batch("PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL;")
        .map_err(err)?;
    let version: i64 = db
        .query_row("PRAGMA user_version", [], |r| r.get(0))
        .map_err(err)?;
    let app: i64 = db
        .query_row("PRAGMA application_id", [], |r| r.get(0))
        .map_err(err)?;
    if (app, version) == (0, 0) {
        let count: i64 = db
            .query_row("SELECT count(*) FROM sqlite_schema", [], |r| r.get(0))
            .map_err(err)?;
        if count != 0 {
            return Err("study.db thuộc ứng dụng khác.".into());
        }
        db.execute_batch(
            "BEGIN IMMEDIATE;
             CREATE TABLE versions(revision INTEGER PRIMARY KEY, payload TEXT NOT NULL);
             CREATE VIRTUAL TABLE lessons USING fts5(
                id UNINDEXED, title, body, cards, folded,
                tokenize='unicode61 remove_diacritics 2'
             );
             PRAGMA application_id=1430869075;
             PRAGMA user_version=1;
             COMMIT;",
        )
        .map_err(err)?;
    } else if (app, version) != (1430869075, 1) {
        return Err("Không nhận diện được định dạng study.db.".into());
    }
    for name in ["Objects", "Workspace", "Backups"] {
        directory(&root.join(name))?;
    }
    db.execute_batch("CREATE TABLE IF NOT EXISTS agent_log(revision INTEGER PRIMARY KEY, at INTEGER NOT NULL, label TEXT NOT NULL)").map_err(err)?;
    Ok(db)
}

fn latest(db: &Connection) -> Result<(u64, Value)> {
    let row: Option<(u64, String)> = db
        .query_row(
            "SELECT revision, payload FROM versions ORDER BY revision DESC LIMIT 1",
            [],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()
        .map_err(err)?;
    match row {
        Some((rev, raw)) => Ok((rev, serde_json::from_str(&raw).map_err(err)?)),
        None => Ok((0, Value::Null)),
    }
}

fn array<'a>(obj: &'a Value, key: &str) -> Result<&'a [Value]> {
    obj[key]
        .as_array()
        .map(Vec::as_slice)
        .ok_or_else(|| INVALID.into())
}

fn field<'a>(obj: &'a Value, key: &str) -> Result<&'a str> {
    obj[key].as_str().ok_or_else(|| INVALID.into())
}

pub(crate) fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn check_objects(root: &Path, data: &Value, verify: bool) -> Result<Vec<Value>> {
    let mut files = BTreeMap::new();
    if data.is_null() {
        return Ok(vec![]);
    }
    for doc in array(data, "docs")? {
        let hash = field(doc, "hash")?;
        if hash.is_empty() {
            continue;
        }
        if hash.len() != 64
            || !hash
                .bytes()
                .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
        {
            return Err(UNSAFE.into());
        }
        let size = doc["size"].as_u64().ok_or(INVALID)?;
        let entry = json!({"hash":hash,"size":size,"type":field(doc,"type")?});
        if let Some(previous) = files.get(hash) {
            if previous != &entry {
                return Err(INVALID.into());
            }
            continue;
        }
        let path = root.join("Objects").join(hash);
        if size == 0 || inspect(&path, false)?.ok_or(OBJECT_ERROR)?.len() != size {
            return Err(OBJECT_ERROR.into());
        }
        if verify {
            let mut file = File::open(path).map_err(err)?;
            let mut digest = Sha256::new();
            let mut buf = vec![0; 128 * 1024];
            loop {
                let n = file.read(&mut buf).map_err(err)?;
                if n == 0 {
                    break;
                }
                digest.update(&buf[..n]);
            }
            if hex(&digest.finalize()) != hash {
                return Err(OBJECT_ERROR.into());
            }
        }
        files.insert(hash, entry);
    }
    Ok(files.into_values().collect())
}

pub fn load(root: &Path) -> Result<Value> {
    let (revision, data) = latest(&open(root)?)?;
    check_objects(root, &data, true)?;
    Ok(json!({"revision":revision,"data":data}))
}

pub fn list(root: &Path) -> Result<Vec<Value>> {
    let (_, data) = latest(&open(root)?)?;
    check_objects(root, &data, false)
}

pub fn retained(root: &Path, hash: &str) -> Result<bool> {
    open(root)?
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM versions, json_each(payload, '$.docs') AS d
                       WHERE json_extract(d.value, '$.hash') = ?1)",
            [hash],
            |r| r.get(0),
        )
        .map_err(err)
}

fn fold(s: &str) -> String {
    s.replace(['đ', 'Đ'], "d")
}

pub fn search(root: &Path, query: &str) -> Result<Vec<Value>> {
    // Treat the query as plain words, never as user-controlled FTS expressions.
    let folded = fold(query);
    let terms = folded
        .split(|c: char| !c.is_alphanumeric())
        .filter(|word| !word.is_empty())
        .take(16)
        .map(|word| format!("\"{}\"*", word.chars().take(80).collect::<String>()))
        .collect::<Vec<_>>()
        .join(" AND ");
    if terms.is_empty() {
        return Ok(vec![]);
    }
    let db = open(root)?;
    let mut stmt = db
        .prepare(
            "SELECT id,title,snippet(lessons,2,'','','…',24) FROM lessons
         WHERE lessons MATCH ?1 ORDER BY rank LIMIT 80",
        )
        .map_err(err)?;
    let rows = stmt
        .query_map([terms], |r| {
            Ok(
                json!({"id":r.get::<_,String>(0)?,"title":r.get::<_,String>(1)?,
                  "snippet":r.get::<_,String>(2)?}),
            )
        })
        .map_err(err)?;
    rows.collect::<rusqlite::Result<Vec<_>>>().map_err(err)
}

fn index(db: &Connection, data: &Value) -> Result<()> {
    db.execute("DELETE FROM lessons", []).map_err(err)?;
    let mut insert = db
        .prepare("INSERT INTO lessons(id,title,body,cards,folded) VALUES(?,?,?,?,?)")
        .map_err(err)?;
    for note in array(data, "notes")? {
        let title = field(note, "title")?;
        let body = field(note, "body")?;
        let mut cards = String::new();
        for card in array(note, "cards")? {
            cards.push_str(field(card, "prompt")?);
            cards.push('\n');
            cards.push_str(field(card, "answer")?);
            cards.push('\n');
        }
        let extra = fold(&format!("{title}\n{body}\n{cards}"));
        insert
            .execute(params![field(note, "id")?, title, body, cards, extra])
            .map_err(err)?;
    }
    Ok(())
}

// The code is just a human-readable hint. The suffix keeps different classes
// and semesters separate even when only the case of their IDs differs.
fn suffix(id: &str) -> String {
    hex(&Sha256::digest(id.as_bytes())[..12])
}

type Projection = BTreeMap<PathBuf, Vec<u8>>;

fn project(data: &Value) -> Result<Projection> {
    let mut files = Projection::new();
    if data.is_null() {
        return Ok(files);
    }
    let mut chapters = BTreeMap::new();
    let mut ids = HashSet::new();
    for course in array(data, "courses")? {
        let id = field(course, "id")?;
        if !ids.insert(id) {
            return Err(INVALID.into());
        }
        let hint: String = field(course, "code")?
            .chars()
            .filter(char::is_ascii_alphanumeric)
            .take(20)
            .collect();
        let dir = PathBuf::from(format!(
            "{}-{}",
            if hint.is_empty() { "Course" } else { &hint },
            suffix(id)
        ));
        for chapter in array(course, "chapters")? {
            if chapters
                .insert(field(chapter, "id")?, dir.clone())
                .is_some()
            {
                return Err(INVALID.into());
            }
        }
        files.insert(
            dir.join("course.json"),
            serde_json::to_vec_pretty(course).map_err(err)?,
        );
        for (key, folder) in [
            ("docs", "Documents"),
            ("questions", "Questions"),
            ("exams", "Exams"),
        ] {
            let rows: Vec<_> = array(data, key)?
                .iter()
                .filter(|d| d["course"] == id)
                .collect();
            files.insert(
                dir.join(folder).join("index.json"),
                serde_json::to_vec_pretty(&rows).map_err(err)?,
            );
        }
        files.insert(
            dir.join("Practice").join("labs.json"),
            serde_json::to_vec_pretty(&course["labs"]).map_err(err)?,
        );
        // Ensure an empty course has a Lessons folder too.
        files.insert(
            dir.join("Lessons").join("chapters.json"),
            serde_json::to_vec_pretty(&course["chapters"]).map_err(err)?,
        );
    }
    for note in array(data, "notes")? {
        let dir = chapters
            .get(field(note, "chapter")?)
            .ok_or(INVALID)?
            .join("Lessons");
        let name = suffix(field(note, "id")?);
        let text = format!("# {}\n\n{}\n", field(note, "title")?, field(note, "body")?);
        files.insert(dir.join(format!("{name}.md")), text.into_bytes());
        files.insert(
            dir.join(format!("{name}.json")),
            serde_json::to_vec_pretty(note).map_err(err)?,
        );
    }
    Ok(files)
}

// Only relative paths generated above are accepted. Inspect every intermediate
// directory before accessing a child, including on cleanup of old projections.
fn target(base: &Path, relative: &Path) -> Result<PathBuf> {
    let mut path = base.to_path_buf();
    let mut parts = relative.components().peekable();
    while let Some(part) = parts.next() {
        let Component::Normal(label) = part else {
            return Err(UNSAFE.into());
        };
        path.push(label);
        if parts.peek().is_some() {
            directory(&path)?;
        }
    }
    inspect(&path, false)?;
    Ok(path)
}

fn replace(path: &Path, bytes: &[u8]) -> Result<()> {
    let tmp = path.with_extension(format!("tmp-{}", std::process::id()));
    let mut file = OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&tmp)
        .map_err(err)?;
    let result = file.write_all(bytes).and_then(|_| file.sync_all());
    drop(file);
    if let Err(error) = result.and_then(|_| fs::rename(&tmp, path)) {
        let _ = fs::remove_file(tmp);
        return Err(err(error));
    }
    Ok(())
}

fn publish(root: &Path, previous: &Value, data: &Value) -> Result<()> {
    let base = root.join("Workspace");
    let old = project(previous)?;
    let new = project(data)?;
    let mut writes = Vec::new();
    let mut deletes = Vec::new();
    for (path, bytes) in &new {
        let dst = target(&base, path)?;
        if let Some(meta) = inspect(&dst, false)? {
            if old.get(path) == Some(bytes) {
                continue;
            }
            if meta.len() > (bytes.len().max(old.get(path).map_or(0, Vec::len))) as u64 {
                return Err("Bản xuất trong Workspace đã được sửa bên ngoài. Hãy chuyển tệp đã sửa ra ngoài trước khi lưu.".into());
            }
            let current = fs::read(&dst).map_err(err)?;
            if &current == bytes {
                continue;
            }
            if old.get(path) != Some(&current) {
                return Err(format!("Giữ nguyên tệp đã sửa ngoài ứng dụng. Hãy chuyển {} ra ngoài kho trước khi lưu.", path.display()));
            }
        }
        writes.push((dst, bytes));
    }
    for (path, bytes) in &old {
        if !new.contains_key(path) {
            let dst = target(&base, path)?;
            if inspect(&dst, false)?.is_some_and(|m| m.len() == bytes.len() as u64)
                && fs::read(&dst).map_err(err)? == *bytes
            {
                deletes.push(dst);
            }
        }
    }
    for (dst, bytes) in writes {
        replace(&dst, bytes)?;
    }
    for dst in deletes {
        fs::remove_file(dst).map_err(err)?;
    }
    Ok(())
}

fn backup(root: &Path, db: &Connection, current: u64, data: &Value) -> Result<()> {
    let slot = format!("revision-{}.json", current % HISTORY);
    let path = target(&root.join("Backups"), Path::new(&slot))?;
    let bytes = serde_json::to_vec(data).map_err(err)?;
    if let Some(meta) = inspect(&path, false)? {
        // Never rotate a user-created file or a snapshot changed outside the app.
        let prior: Option<String> = db
            .query_row(
                "SELECT payload FROM versions WHERE revision=?1",
                [current.saturating_sub(HISTORY)],
                |r| r.get(0),
            )
            .optional()
            .map_err(err)?;
        let max = bytes.len().max(prior.as_ref().map_or(0, String::len));
        let conflict = format!(
            "Tệp {slot} trong Backups đã thay đổi. Hãy chuyển tệp ra ngoài kho trước khi lưu."
        );
        if meta.len() > max as u64 {
            return Err(conflict);
        }
        let existing = fs::read(&path).map_err(err)?;
        if existing == bytes {
            return Ok(());
        }
        if prior.as_deref().map(str::as_bytes) != Some(existing.as_slice()) {
            return Err(conflict);
        }
    }
    replace(&path, &bytes)
}

pub fn journal(root: &Path) -> Result<Vec<Value>> {
    let db = open(root)?;
    let (current, _) = latest(&db)?;
    let mut q = db
        .prepare("SELECT revision,at,label FROM agent_log ORDER BY revision DESC LIMIT 100")
        .map_err(err)?;
    let rows=q.query_map([],|r|{
        let rev=r.get::<_,u64>(0)?;
        Ok(json!({"revision":rev,"at":r.get::<_,u64>(1)?,"label":r.get::<_,String>(2)?,"undo":rev==current&&rev>1}))
    }).map_err(err)?;
    rows.collect::<rusqlite::Result<Vec<_>>>().map_err(err)
}
pub fn prior(root: &Path, revision: u64) -> Result<Value> {
    let db = open(root)?;
    let data:String=db.query_row("SELECT payload FROM versions WHERE revision+1=?1 AND ?1=(SELECT MAX(revision) FROM versions) AND EXISTS(SELECT 1 FROM agent_log WHERE revision=?1)",[revision],|r|r.get(0)).map_err(err)?;
    let previous = serde_json::from_str(&data).map_err(err)?;
    check_objects(root, &previous, true)?;
    Ok(previous)
}
#[cfg(test)]
pub fn save(root: &Path, revision: u64, data: Value) -> Result<u64> {
    save_logged(root, revision, data, None)
}
pub fn save_logged(root: &Path, revision: u64, data: Value, audit: Option<String>) -> Result<u64> {
    if data["version"] != 5 || revision >= 9_007_199_254_740_991 {
        return Err(INVALID.into());
    }
    let mut db = open(root)?;
    let tx = db
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(err)?;
    let (current, previous) = latest(&tx)?;
    if current != revision {
        return Err(
            "Kho đã thay đổi trong cửa sổ khác. Hãy xuất bản sao trước khi tải lại.".into(),
        );
    }
    check_objects(root, &data, false)?;
    let next = current + 1;
    if let Some(label) = audit {
        if label.len() > 8192 {
            return Err(INVALID.into());
        }
        tx.execute(
            "INSERT INTO agent_log VALUES(?1,unixepoch(),?2)",
            params![next, label],
        )
        .map_err(err)?;
    }
    index(&tx, &data)?;
    tx.execute(
        "INSERT INTO versions(revision,payload) VALUES(?1,?2)",
        params![next, data.to_string()],
    )
    .map_err(err)?;
    if current != 0 {
        backup(root, &tx, current, &previous)?;
    }
    tx.execute(
        "DELETE FROM versions WHERE revision < ?1",
        [next.saturating_sub(HISTORY)],
    )
    .map_err(err)?;
    publish(root, &previous, &data)?;
    tx.commit().map_err(err)?;
    Ok(next)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn undo_only_latest_agent_update() {
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path();
        save(p, 0, fixture()).unwrap();
        save_logged(p, 1, fixture(), Some("agent".into())).unwrap();
        assert_eq!(prior(p, 2).unwrap(), fixture());
        assert_eq!(journal(p).unwrap()[0]["undo"], true);
        save(p, 2, fixture()).unwrap();
        assert!(prior(p, 2).is_err());
    }

    fn fixture() -> Value {
        json!({
            "version":5, "courses":[
                {"id":"a","code":"IT007","chapters":[{"id":"ch1"}]},
                {"id":"b","code":"IT007","chapters":[{"id":"ch2"}]}
            ],
            "notes":[
                {"id":"n1","title":"Hệ điều hành","body":"Lập lịch tiến trình","chapter":"ch1",
                 "cards":[{"prompt":"Roadmap","answer":"Quantum"}]},
                {"id":"n2","title":"Ôn tập","body":"Trang bộ nhớ","chapter":"ch2","cards":[]}
            ],
            "docs":[], "questions":[], "exams":[]
        })
    }

    #[test]
    fn persists_searches_and_preserves_previous_revision() {
        let tmp = tempfile::tempdir().unwrap();
        let p = tmp.path();
        assert_eq!(load(p).unwrap(), json!({"revision":0,"data":null}));
        let mut d = fixture();
        assert_eq!(save(p, 0, d.clone()).unwrap(), 1);
        assert_eq!(load(p).unwrap()["data"], d);
        assert_eq!(fs::read_dir(p.join("Workspace")).unwrap().count(), 2);
        let md = p.join(format!(
            "Workspace/IT007-{}/Lessons/{}.md",
            suffix("a"),
            suffix("n1")
        ));
        assert!(fs::read_to_string(&md).unwrap().contains("Lập lịch"));
        for term in ["he dieu", "lap lich", "quant", "tiến trình"] {
            let hits = search(p, term).unwrap();
            assert_eq!(hits.len(), 1);
            assert_eq!(hits[0]["id"], "n1");
        }
        assert!(search(p, "\"'();~&").unwrap().is_empty());
        d["notes"][0]["body"] = json!("Thay mới");
        assert!(save(p, 0, d.clone()).is_err());
        assert_eq!(save(p, 1, d).unwrap(), 2);
        assert!(search(p, "lap lich").unwrap().is_empty());
        let snapshot = fs::read(p.join("Backups/revision-1.json")).unwrap();
        assert_eq!(
            serde_json::from_slice::<Value>(&snapshot).unwrap(),
            fixture()
        );
    }

    #[test]
    fn corrupt_objects_block_load_and_missing_objects_roll_back() {
        let tmp = tempfile::tempdir().unwrap();
        let p = tmp.path();
        let mut d = fixture();
        let hash = hex(&Sha256::digest(b"abc"));
        let doc = json!({"hash":hash,"size":3,"course":"a","type":"PDF"});
        d["docs"] = json!([doc, doc]);
        assert!(save(p, 0, d.clone()).is_err());
        assert_eq!(load(p).unwrap()["revision"], 0);
        let path = p.join("Objects").join(&hash);
        fs::write(&path, b"abc").unwrap();
        save(p, 0, d.clone()).unwrap();
        assert_eq!(list(p).unwrap().len(), 1);
        fs::write(&path, b"bad").unwrap();
        assert!(load(p).is_err());
        fs::write(&path, b"abc").unwrap();
        assert_eq!(load(p).unwrap()["data"], d);
        for rev in 1..=HISTORY {
            save(p, rev, fixture()).unwrap();
            assert!(retained(p, &hash).unwrap());
        }
        save(p, HISTORY + 1, fixture()).unwrap();
        assert!(!retained(p, &hash).unwrap());
    }

    #[test]
    fn path_inputs_cannot_escape_or_clobber_manual_work() {
        let tmp = tempfile::tempdir().unwrap();
        let p = tmp.path();
        let mut d = fixture();
        d["courses"][0]["code"] = json!("../../CON");
        d["notes"][0]["id"] = json!("../../study.db");
        save(p, 0, d.clone()).unwrap();
        let md = p.join(format!(
            "Workspace/CON-{}/Lessons/{}.md",
            suffix("a"),
            suffix("../../study.db")
        ));
        fs::write(&md, b"manual work").unwrap();
        d["notes"][0]["body"] = json!("replacement");
        assert!(save(p, 1, d.clone()).is_err());
        assert_eq!(fs::read(md).unwrap(), b"manual work");
        assert_eq!(load(p).unwrap()["revision"], 1);
        assert!(search(p, "replacement").unwrap().is_empty());
        d["docs"] = json!([{"hash":"../study.db","size":1,"type":"PDF"}]);
        assert_eq!(save(p, 1, d).unwrap_err(), UNSAFE);
    }

    #[test]
    fn unrelated_database_stays_untouched() {
        let tmp = tempfile::tempdir().unwrap();
        let path = tmp.path().join("study.db");
        Connection::open(&path)
            .unwrap()
            .execute_batch("CREATE TABLE other(a);")
            .unwrap();
        let before = fs::read(&path).unwrap();
        assert!(load(tmp.path()).is_err());
        assert_eq!(fs::read(&path).unwrap(), before);
        assert!(!tmp.path().join("Workspace").exists());
    }

    #[test]
    fn existing_unmanaged_backup_is_protected() {
        let tmp = tempfile::tempdir().unwrap();
        let p = tmp.path();
        save(p, 0, fixture()).unwrap();
        let backup = p.join("Backups/revision-1.json");
        fs::write(&backup, b"keep").unwrap();
        assert!(save(p, 1, fixture()).is_err());
        assert_eq!(fs::read(backup).unwrap(), b"keep");
        assert_eq!(load(p).unwrap()["revision"], 1);
    }

    #[cfg(unix)]
    #[test]
    fn reject_linked_directories() {
        let tmp = tempfile::tempdir().unwrap();
        let outside = tempfile::tempdir().unwrap();
        std::os::unix::fs::symlink(outside.path(), tmp.path().join("Workspace")).unwrap();
        assert_eq!(save(tmp.path(), 0, fixture()).unwrap_err(), UNSAFE);
        assert_eq!(fs::read_dir(outside.path()).unwrap().count(), 0);
    }
}
