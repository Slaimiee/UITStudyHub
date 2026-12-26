use sha2::{Digest, Sha256};
use std::{
    fs,
    io::{Read, Seek, SeekFrom, Write},
    path::{Path, PathBuf},
};

pub fn safe(path: &Path) -> Result<(), String> {
    let meta = fs::symlink_metadata(path).map_err(|e| e.to_string())?;
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if meta.file_attributes() & 0x400 != 0 {
            return Err("Không dùng đường dẫn liên kết.".into());
        }
    }
    if meta.is_symlink() {
        return Err("Không dùng liên kết.".into());
    }
    Ok(())
}

pub fn location(root: &Path, hash: &str) -> Result<PathBuf, String> {
    if hash.len() != 64
        || !hash
            .bytes()
            .all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
    {
        return Err("Mã tệp không hợp lệ.".into());
    }
    safe(root)?;
    let dir = root.join("Objects");
    if !dir.exists() {
        fs::create_dir(&dir).map_err(|e| e.to_string())?
    }
    safe(&dir)?;
    let path = dir.join(hash);
    if path.exists() {
        safe(&path)?
    }
    Ok(path)
}

pub fn stage(root: &Path, hash: &str, size: u64, offset: u64, bytes: &[u8]) -> Result<(), String> {
    let path = location(root, hash)?;
    if size > 64 * 1024 * 1024
        || bytes.is_empty()
        || bytes.len() > 262144
        || offset > size
        || bytes.len() as u64 > size - offset
    {
        return Err("Kích thước đoạn tệp không hợp lệ.".into());
    }
    let part = path.with_extension("part");
    if offset == 0 && part.exists() {
        safe(&part)?;
        fs::remove_file(&part).map_err(|e| e.to_string())?;
    }
    if offset != 0 {
        safe(&part)?
    }
    let mut file = fs::OpenOptions::new()
        .append(true)
        .create_new(offset == 0)
        .open(&part)
        .map_err(|e| e.to_string())?;
    if file.metadata().map_err(|e| e.to_string())?.len() != offset {
        return Err("Sai thứ tự đoạn tệp.".into());
    }
    file.write_all(bytes).map_err(|e| e.to_string())?;
    if offset + bytes.len() as u64 == size {
        file.sync_all().map_err(|e| e.to_string())?;
        drop(file);
        let mut input = fs::File::open(&part).map_err(|e| e.to_string())?;
        let mut digest = Sha256::new();
        let mut buf = [0; 65536];
        loop {
            let n = input.read(&mut buf).map_err(|e| e.to_string())?;
            if n == 0 {
                break;
            }
            digest.update(&buf[..n]);
        }
        drop(input);
        if crate::vault::hex(&digest.finalize()) != hash {
            let _ = fs::remove_file(part);
            return Err("Tệp không khớp mã kiểm tra.".into());
        }
        fs::rename(part, path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

pub fn read(root: &Path, hash: &str, start: u64, end: Option<u64>) -> Result<Vec<u8>, String> {
    let mut f = fs::File::open(location(root, hash)?).map_err(|e| e.to_string())?;
    let len = f.metadata().map_err(|e| e.to_string())?.len();
    let end = end.unwrap_or(len).min(len);
    if end <= start {
        return Ok(vec![]);
    }
    if end - start > 64 * 1024 * 1024 {
        return Err("Phạm vi đọc quá lớn.".into());
    }
    f.seek(SeekFrom::Start(start)).map_err(|e| e.to_string())?;
    let mut buffer = vec![0; (end - start) as usize];
    f.read_exact(&mut buffer).map_err(|e| e.to_string())?;
    Ok(buffer)
}

#[test]
fn round_trip() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let h = crate::vault::hex(&Sha256::digest(b"hello"));
    assert!(location(root, "../file").is_err());
    assert!(stage(root, &h, 5, 0, b"world").is_err());
    stage(root, &h, 5, 0, b"he").unwrap();
    assert!(stage(root, &h, 5, 1, b"llo").is_err());
    stage(root, &h, 5, 2, b"llo").unwrap();
    assert_eq!(read(root, &h, 1, Some(4)).unwrap(), b"ell");
}
